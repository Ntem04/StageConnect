import time
from datetime import datetime, timedelta, timezone
from urllib.parse import quote

from flask import Blueprint, current_app, g, jsonify, make_response, request

from ...audit import audit
from ...db import init_db, prisma
from ...mail_templates import reset_email, verification_email
from ...mailer import send_email
from ...middleware import (
    clear_session_cookie,
    create_session_token,
    require_auth,
    set_session_cookie,
)
from ...middleware.ratelimit import limiter
from ...passwords import dummy_hash, hash_password, needs_rehash, verify_password
from ...services import load_student_profile
from ...tokens import consume_token, issue_token
from ...validation import (
    ValidationError,
    clean_bool,
    clean_email,
    clean_matricule,
    clean_name,
    clean_password,
    clean_phone,
    clean_text,
    require_json_object,
)

auth_bp = Blueprint("auth", __name__)

# Plafonds de tentatives (fenêtre en secondes)
LOGIN_PER_IP = (30, 600)
LOGIN_PER_IDENTIFIER = (5, 900)
REGISTER_PER_IP = (10, 3600)
PASSWORD_CHANGE_PER_USER = (5, 900)
FORGOT_PER_IP = (5, 900)
FORGOT_PER_EMAIL = (3, 3600)
RESET_PER_IP = (10, 900)
VERIFICATION_RESEND_PER_USER = (3, 3600)

# Durée minimale d'une demande de réinitialisation : un compte inconnu et un compte existant
# répondent dans le même temps, ce qui empêche de deviner les adresses inscrites (CWE-204, CWE-208)
FORGOT_MIN_SECONDS = 0.4
FORGOT_MESSAGE = "Si cette adresse correspond à un compte, un e-mail vient d'être envoyé."
INVALID_LINK_MESSAGE = "Lien invalide ou expiré. Demandez un nouveau lien."

# Verrouillage du compte, enregistré en base : il survit aux redémarrages et vaut pour tous les
# serveurs, contrairement au compteur en mémoire. Seuil volontairement plus haut que celui-ci.
ACCOUNT_LOCK_AFTER = 5
ACCOUNT_LOCK_DURATION = timedelta(minutes=15)

LOGIN_FAILED_MESSAGE = "Identifiants invalides ou compte temporairement verrouillé."


def _client_ip() -> str:
    return request.remote_addr or "inconnue"


def _too_many(retry_after: int):
    response = jsonify({"error": "Trop de tentatives. Réessayez plus tard."})
    response.status_code = 429
    response.headers["Retry-After"] = str(retry_after)
    return response


def _aware(value: datetime) -> datetime:
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


def _link(path: str, token: str) -> str:
    # Adresse du site fixée dans la configuration, jamais déduite de la requête (injection d'en-tête Host)
    return f"{current_app.config['FRONTEND_URL']}{path}?token={quote(token)}"


def _send_verification_email(user_id: str, email: str, first_name: str) -> None:
    ttl = current_app.config["VERIFY_TOKEN_TTL"]
    token = issue_token(user_id, "EMAIL_VERIFICATION", ttl)
    subject, html, text = verification_email(first_name, _link("/verify-email", token), int(ttl.total_seconds() // 3600))
    send_email(email, subject, html, text)


def _session_response(user, profile: dict, status: int, *, remember: bool = False, extra: dict | None = None):
    """Réponse avec la session dans un cookie HttpOnly. Le jeton lui-même n'est jamais dans le JSON."""
    token, csrf = create_session_token(user.id, user.role, user.tokenVersion, remember)
    body = {"student": profile, "csrfToken": csrf, **(extra or {})}
    response = make_response(jsonify(body), status)
    set_session_cookie(response, token, remember)
    return response


def _find_user(identifier: str):
    """Compte à partir d'une adresse e-mail ou d'un matricule (unique, sinon refusé)."""
    if "@" in identifier:
        return prisma.user.find_unique(where={"email": identifier.lower()})
    matches = prisma.student.find_many(where={"matricule": identifier.upper()}, take=2)
    if len(matches) != 1:  # inconnu ou ambigu : on ne devine pas
        return None
    return prisma.user.find_unique(where={"id": matches[0].userId})


def _record_failure(user) -> None:
    updated = prisma.user.update(where={"id": user.id}, data={"failedLoginCount": {"increment": 1}})
    if updated.failedLoginCount >= ACCOUNT_LOCK_AFTER:
        prisma.user.update(
            where={"id": user.id},
            data={
                "failedLoginCount": 0,
                "lockedUntil": datetime.now(timezone.utc) + ACCOUNT_LOCK_DURATION,
            },
        )
        audit("ACCOUNT_LOCKED", user_id=user.id, entity_type="User", entity_id=user.id)


@auth_bp.post("/login")
def login():
    data = require_json_object(request.get_json(silent=True))
    identifier = str(data.get("email", "")).strip()[:254]
    password = data.get("password")
    remember = clean_bool(data.get("remember"), False)
    if not identifier or not isinstance(password, str) or not password or len(password) > 128:
        return jsonify({"error": "Identifiant et mot de passe requis."}), 400

    ip_key = f"login:ip:{_client_ip()}"
    id_key = f"login:id:{identifier.lower()}"
    wait = max(
        limiter.retry_after(ip_key, *LOGIN_PER_IP),
        limiter.retry_after(id_key, *LOGIN_PER_IDENTIFIER),
    )
    if wait:
        audit("LOGIN_THROTTLED")
        return _too_many(wait)

    init_db()
    user = _find_user(identifier)
    stored_hash = user.passwordHash if user and user.passwordHash else dummy_hash()
    password_ok = verify_password(password, stored_hash)  # toujours calculé, même sans compte
    locked = bool(user and user.lockedUntil and _aware(user.lockedUntil) > datetime.now(timezone.utc))

    if not (user and user.passwordHash and password_ok) or user.status != "ACTIVE" or locked:
        limiter.register(ip_key, LOGIN_PER_IP[1])
        limiter.register(id_key, LOGIN_PER_IDENTIFIER[1])
        if user and not locked:
            _record_failure(user)
        audit("LOGIN_FAILED", user_id=user.id if user else None)
        # Même réponse pour un compte inconnu, un mauvais mot de passe, un compte verrouillé ou suspendu
        return jsonify({"error": LOGIN_FAILED_MESSAGE}), 401

    if current_app.config["REQUIRE_VERIFIED_EMAIL"] and user.emailVerifiedAt is None:
        # Ici le mot de passe est correct : on peut le dire sans révéler l'existence du compte à un tiers
        return jsonify({"error": "Confirmez votre adresse e-mail avant de vous connecter (lien reçu à l'inscription)."}), 403

    profile = load_student_profile(user.id)
    if profile is None:
        return jsonify({"error": "Ce compte n'est pas un compte étudiant."}), 403

    updates: dict = {"failedLoginCount": 0, "lockedUntil": None, "lastLoginAt": datetime.now(timezone.utc)}
    if needs_rehash(user.passwordHash):  # ancien format (scrypt) : passage à bcrypt sans rien demander
        updates["passwordHash"] = hash_password(password)
    prisma.user.update(where={"id": user.id}, data=updates)

    limiter.clear(id_key)
    audit("LOGIN_SUCCESS", user_id=user.id, entity_type="User", entity_id=user.id)
    return _session_response(user, profile, 200, remember=remember)


@auth_bp.post("/register")
def register():
    data = require_json_object(request.get_json(silent=True))

    ip_key = f"register:ip:{_client_ip()}"
    wait = limiter.retry_after(ip_key, *REGISTER_PER_IP)
    if wait:
        return _too_many(wait)
    limiter.register(ip_key, REGISTER_PER_IP[1])

    if data.get("acceptedTerms") is not True:
        raise ValidationError("Vous devez accepter les conditions d'utilisation et la politique de confidentialité.")
    email = clean_email(data.get("email"))
    password = clean_password(data.get("password"))
    first_name = clean_name(data.get("firstName"), "Prénom")
    last_name = clean_name(data.get("lastName"), "Nom")
    matricule = clean_matricule(data.get("matricule"))
    phone = clean_phone(data.get("phone"))
    level = clean_text(data.get("level"), "Niveau", 80)
    major = clean_text(data.get("fieldOfStudy"), "Filière", 120)

    init_db()
    # Réponse identique que l'e-mail ou le matricule soit déjà pris : n'indique pas qui est inscrit
    taken_message = {"error": "Impossible de créer le compte avec ces informations."}
    if prisma.user.find_unique(where={"email": email}) is not None:
        return jsonify(taken_message), 409
    if prisma.student.find_first(where={"matricule": matricule}) is not None:
        return jsonify(taken_message), 409

    user = prisma.user.create(
        data={
            "email": email,
            "passwordHash": hash_password(password),
            "role": "STUDENT",  # jamais fourni par le client (CWE-915)
            "student": {
                "create": {
                    "firstName": first_name,
                    "lastName": last_name,
                    "matricule": matricule,
                    "phone": phone,
                    "level": level,
                    "major": major,
                }
            },
            # Preuve du consentement (RGPD art. 7), créée dans la même opération que le compte :
            # jamais de compte sans trace de ce que l'étudiant a accepté.
            "consents": {
                "create": [
                    {"type": consent_type, "version": current_app.config["CONSENT_VERSION"]}
                    for consent_type in ("TERMS", "PRIVACY")
                ]
            },
        },
    )
    audit("REGISTER", user_id=user.id, entity_type="User", entity_id=user.id)
    _send_verification_email(user.id, user.email, first_name)
    return _session_response(user, load_student_profile(user.id), 201)


@auth_bp.get("/session")
@require_auth
def session():
    """Profil et jeton CSRF de la session en cours : appelé au chargement de l'application."""
    profile = load_student_profile(g.current_user_id)
    if profile is None:
        return jsonify({"error": "Profil introuvable."}), 404
    return jsonify({"student": profile, "csrfToken": g.current_csrf}), 200


@auth_bp.get("/me")
@require_auth
def me():
    profile = load_student_profile(g.current_user_id)
    if profile is None:
        return jsonify({"error": "Profil introuvable."}), 404
    return jsonify(profile), 200


@auth_bp.post("/logout")
@require_auth
def logout():
    # Incrémenter la version invalide immédiatement toute copie du cookie déjà émise
    init_db()
    prisma.user.update(where={"id": g.current_user_id}, data={"tokenVersion": {"increment": 1}})
    audit("LOGOUT", user_id=g.current_user_id, entity_type="User", entity_id=g.current_user_id)
    response = make_response(jsonify({"message": "Déconnexion réussie."}), 200)
    clear_session_cookie(response)
    return response


@auth_bp.post("/change-password")
@require_auth
def change_password():
    data = require_json_object(request.get_json(silent=True))
    current_password = data.get("currentPassword")
    if not isinstance(current_password, str) or not current_password or len(current_password) > 128:
        raise ValidationError("Mot de passe actuel requis.")
    new_password = clean_password(data.get("newPassword"), "Nouveau mot de passe")
    if new_password == current_password:
        raise ValidationError("Le nouveau mot de passe doit être différent de l'actuel.")

    key = f"password:user:{g.current_user_id}"
    wait = limiter.retry_after(key, *PASSWORD_CHANGE_PER_USER)
    if wait:
        return _too_many(wait)

    init_db()
    user = prisma.user.find_unique(where={"id": g.current_user_id})
    if not user or not user.passwordHash or not verify_password(current_password, user.passwordHash):
        limiter.register(key, PASSWORD_CHANGE_PER_USER[1])
        audit("PASSWORD_CHANGE_FAILED", user_id=g.current_user_id)
        return jsonify({"error": "Mot de passe actuel incorrect."}), 401

    updated = prisma.user.update(
        where={"id": user.id},
        data={
            "passwordHash": hash_password(new_password),
            "passwordChangedAt": datetime.now(timezone.utc),
            "tokenVersion": {"increment": 1},  # coupe toutes les autres sessions
        },
    )
    limiter.clear(key)
    audit("PASSWORD_CHANGED", user_id=user.id, entity_type="User", entity_id=user.id)
    # Nouvelle session pour l'appareil en cours : l'étudiant n'est pas déconnecté
    profile = load_student_profile(user.id)
    return _session_response(updated, profile, 200, extra={"message": "Mot de passe mis à jour."})


@auth_bp.post("/forgot-password")
def forgot_password():
    started = time.perf_counter()
    data = require_json_object(request.get_json(silent=True))
    email = clean_email(data.get("email"))

    ip_key = f"forgot:ip:{_client_ip()}"
    email_key = f"forgot:email:{email}"
    ip_wait = limiter.retry_after(ip_key, *FORGOT_PER_IP)
    if ip_wait:
        return _too_many(ip_wait)
    limiter.register(ip_key, FORGOT_PER_IP[1])

    # Limite par adresse : au-delà, on répond comme d'habitude sans rien envoyer.
    # Un « 429 » révélerait qu'un compte existe et laisserait harceler une boîte mail.
    if not limiter.retry_after(email_key, *FORGOT_PER_EMAIL):
        limiter.register(email_key, FORGOT_PER_EMAIL[1])
        init_db()
        user = prisma.user.find_unique(where={"email": email})
        if user is not None and user.status == "ACTIVE" and user.passwordHash:
            student = prisma.student.find_unique(where={"userId": user.id})
            ttl = current_app.config["RESET_TOKEN_TTL"]
            token = issue_token(user.id, "PASSWORD_RESET", ttl)
            subject, html, text = reset_email(
                student.firstName if student else "", _link("/reset-password", token), int(ttl.total_seconds() // 60)
            )
            send_email(user.email, subject, html, text)
            audit("PASSWORD_RESET_REQUESTED", user_id=user.id, entity_type="User", entity_id=user.id)
        else:
            audit("PASSWORD_RESET_UNKNOWN_ACCOUNT")

    remaining = FORGOT_MIN_SECONDS - (time.perf_counter() - started)
    if remaining > 0:
        time.sleep(remaining)
    return jsonify({"message": FORGOT_MESSAGE}), 202


@auth_bp.post("/reset-password")
def reset_password():
    data = require_json_object(request.get_json(silent=True))
    ip_key = f"reset:ip:{_client_ip()}"
    wait = limiter.retry_after(ip_key, *RESET_PER_IP)
    if wait:
        return _too_many(wait)
    limiter.register(ip_key, RESET_PER_IP[1])

    # Mot de passe contrôlé AVANT d'utiliser le lien : un mot de passe refusé ne le « brûle » pas
    new_password = clean_password(data.get("newPassword"), "Nouveau mot de passe")
    init_db()
    user_id = consume_token(data.get("token"), "PASSWORD_RESET")
    if user_id is None:
        audit("PASSWORD_RESET_REFUSED")
        return jsonify({"error": INVALID_LINK_MESSAGE}), 400

    now = datetime.now(timezone.utc)
    user = prisma.user.find_unique(where={"id": user_id})
    updates: dict = {
        "passwordHash": hash_password(new_password),
        "passwordChangedAt": now,
        "tokenVersion": {"increment": 1},  # coupe toutes les sessions ouvertes, y compris celle d'un voleur
        "failedLoginCount": 0,
        "lockedUntil": None,
    }
    if user is not None and user.emailVerifiedAt is None:
        updates["emailVerifiedAt"] = now  # le lien est arrivé dans la boîte de l'étudiant : adresse prouvée
    prisma.user.update(where={"id": user_id}, data=updates)
    audit("PASSWORD_RESET_DONE", user_id=user_id, entity_type="User", entity_id=user_id)
    # Pas de connexion automatique : l'étudiant se reconnecte avec son nouveau mot de passe
    return jsonify({"message": "Mot de passe mis à jour. Vous pouvez vous connecter."}), 200


@auth_bp.post("/verify-email")
def verify_email():
    data = require_json_object(request.get_json(silent=True))
    ip_key = f"verify:ip:{_client_ip()}"
    wait = limiter.retry_after(ip_key, *RESET_PER_IP)
    if wait:
        return _too_many(wait)
    limiter.register(ip_key, RESET_PER_IP[1])

    init_db()
    user_id = consume_token(data.get("token"), "EMAIL_VERIFICATION")
    if user_id is None:
        return jsonify({"error": INVALID_LINK_MESSAGE}), 400
    prisma.user.update(where={"id": user_id}, data={"emailVerifiedAt": datetime.now(timezone.utc)})
    audit("EMAIL_VERIFIED", user_id=user_id, entity_type="User", entity_id=user_id)
    return jsonify({"message": "Adresse e-mail confirmée."}), 200


@auth_bp.post("/send-verification")
@require_auth
def send_verification():
    init_db()
    user = prisma.user.find_unique(where={"id": g.current_user_id})
    if user is None:
        return jsonify({"error": "Profil introuvable."}), 404
    if user.emailVerifiedAt is not None:
        return jsonify({"message": "Adresse déjà confirmée."}), 200

    key = f"verify-resend:user:{user.id}"
    wait = limiter.retry_after(key, *VERIFICATION_RESEND_PER_USER)
    if wait:
        return _too_many(wait)
    limiter.register(key, VERIFICATION_RESEND_PER_USER[1])

    student = prisma.student.find_unique(where={"userId": user.id})
    _send_verification_email(user.id, user.email, student.firstName if student else "")
    return jsonify({"message": "E-mail de confirmation envoyé."}), 202


# Connexion avec Google : routes /google/* sur le même blueprint (importé en dernier, il utilise les aides ci-dessus)
from . import google  # noqa: E402,F401
