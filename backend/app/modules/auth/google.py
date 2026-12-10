"""Connexion avec Google : OAuth 2.0 / OpenID Connect, flux « code d'autorisation » côté serveur.

Protections :
- `state` lié au navigateur par un cookie signé : empêche qu'on connecte la victime au compte d'un attaquant
  (CSRF de connexion) ; usage unique, le cookie est supprimé dès le retour de Google.
- `nonce` : l'identité reçue correspond à CETTE demande, pas à une demande rejouée.
- PKCE (S256) : un code d'autorisation intercepté est inutilisable sans le secret gardé côté serveur.
- Le secret client ne quitte jamais le serveur : l'échange du code se fait de serveur à serveur.
- Adresse e-mail acceptée seulement si Google l'a vérifiée (`email_verified`).
- Redirections uniquement vers FRONTEND_URL : aucun paramètre de la requête ne choisit la destination.
"""

import base64
import hashlib
import hmac
import secrets
from datetime import datetime, timezone
from urllib.parse import urlencode

import httpx
import jwt
from flask import current_app, jsonify, make_response, redirect, request

from ...audit import audit
from ...db import init_db, prisma
from ...middleware import create_session_token, set_session_cookie
from ...middleware.ratelimit import limiter
from ...services import load_student_profile
from ...validation import (
    ValidationError,
    clean_email,
    clean_matricule,
    clean_name,
    clean_phone,
    clean_text,
    require_json_object,
)
from . import REGISTER_PER_IP, _client_ip, _session_response, auth_bp

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs"
GOOGLE_ISSUERS = frozenset({"https://accounts.google.com", "accounts.google.com"})

FLOW_COOKIE = "sc_goauth"  # état de la connexion en cours (10 min)
SIGNUP_COOKIE = "sc_gsignup"  # identité Google en attente de finalisation de l'inscription (15 min)
FLOW_PATH = "/api/auth/google"
FLOW_AUDIENCE = "stageconnect-google-flow"
FLOW_TTL = 600
SIGNUP_TTL = 900
START_PER_IP = (20, 600)
CALLBACK_PER_IP = (30, 600)


class GoogleAuthError(RuntimeError):
    """Échec de l'échange avec Google ou identité refusée. Le détail n'est jamais montré à l'utilisateur."""


# --- jetons signés des cookies de flux ------------------------------------------------------------

def _sign(payload: dict, ttl: int) -> str:
    now = int(datetime.now(timezone.utc).timestamp())
    body = {**payload, "aud": FLOW_AUDIENCE, "iat": now, "exp": now + ttl}
    return jwt.encode(body, current_app.config["JWT_SECRET"], algorithm="HS256")


def _verify(token: str | None, purpose: str) -> dict | None:
    if not token:
        return None
    try:
        data = jwt.decode(
            token,
            current_app.config["JWT_SECRET"],
            algorithms=["HS256"],
            audience=FLOW_AUDIENCE,
            options={"require": ["exp", "iat", "aud"]},
        )
    except jwt.PyJWTError:
        return None
    return data if data.get("purpose") == purpose else None


def _set_flow_cookie(response, name: str, value: str, ttl: int) -> None:
    # Lax : le cookie doit accompagner le retour de Google (navigation depuis un autre site)
    response.set_cookie(
        name, value, max_age=ttl, httponly=True, secure=current_app.config["COOKIE_SECURE"],
        samesite="Lax", path=FLOW_PATH,
    )


def _clear_flow_cookie(response, name: str) -> None:
    response.delete_cookie(
        name, path=FLOW_PATH, secure=current_app.config["COOKIE_SECURE"], httponly=True, samesite="Lax"
    )


def _frontend(path: str, **params: str):
    base = f"{current_app.config['FRONTEND_URL']}{path}"
    return f"{base}?{urlencode(params)}" if params else base


def _b64url(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _failure(reason: str, error: str = "google_failed", user_id: str | None = None):
    audit("GOOGLE_FAILED", user_id=user_id, entity_type="reason", entity_id=reason)
    response = redirect(_frontend("/login", error=error), code=302)
    _clear_flow_cookie(response, FLOW_COOKIE)
    return response


# --- échange avec Google ---------------------------------------------------------------------------

_jwks: jwt.PyJWKClient | None = None


def _jwks_client() -> jwt.PyJWKClient:
    """Clés publiques de Google, mises en cache une heure."""
    global _jwks
    if _jwks is None:
        _jwks = jwt.PyJWKClient(GOOGLE_JWKS_URL, cache_keys=True, lifespan=3600, timeout=10)
    return _jwks


def _exchange_code(code: str, verifier: str) -> dict:
    """Échange le code contre l'identité. Renvoie les informations de l'id_token (à valider ensuite)."""
    cfg = current_app.config
    try:
        response = httpx.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": cfg["GOOGLE_CLIENT_ID"],
                "client_secret": cfg["GOOGLE_CLIENT_SECRET"],
                "redirect_uri": f"{cfg['API_PUBLIC_URL']}/api/auth/google/callback",
                "grant_type": "authorization_code",
                "code_verifier": verifier,
            },
            timeout=10.0,
            follow_redirects=False,
        )
    except httpx.HTTPError:
        raise GoogleAuthError("Google injoignable") from None
    if response.status_code != 200:
        raise GoogleAuthError(f"Google a répondu HTTP {response.status_code}")  # jamais le corps : il peut citer le secret
    id_token = response.json().get("id_token")
    if not isinstance(id_token, str):
        raise GoogleAuthError("id_token absent")
    try:
        # Double barrière : le jeton vient de Google en TLS, ET sa signature RS256 est vérifiée avec les
        # clés publiques de Google (en cache 1 h). Émetteur, destinataire et dates sont contrôlés ici,
        # le nonce et l'adresse vérifiée dans _validate_claims.
        signing_key = _jwks_client().get_signing_key_from_jwt(id_token)
        return jwt.decode(
            id_token,
            signing_key.key,
            algorithms=["RS256"],
            audience=cfg["GOOGLE_CLIENT_ID"],
            issuer=list(GOOGLE_ISSUERS),
            options={"require": ["exp", "iat", "iss", "aud", "sub"]},
        )
    except jwt.PyJWTError:
        raise GoogleAuthError("id_token invalide") from None


def _validate_claims(claims: dict, nonce: str) -> dict:
    cfg = current_app.config
    now = datetime.now(timezone.utc).timestamp()
    audience = claims.get("aud")
    audiences = audience if isinstance(audience, list) else [audience]

    if claims.get("iss") not in GOOGLE_ISSUERS:
        raise GoogleAuthError("émetteur inattendu")
    if cfg["GOOGLE_CLIENT_ID"] not in audiences or (len(audiences) > 1 and claims.get("azp") != cfg["GOOGLE_CLIENT_ID"]):
        raise GoogleAuthError("destinataire inattendu")
    exp, iat = claims.get("exp"), claims.get("iat")
    if not isinstance(exp, (int, float)) or exp <= now:
        raise GoogleAuthError("jeton expiré")
    if not isinstance(iat, (int, float)) or iat > now + 60 or now - iat > FLOW_TTL:
        raise GoogleAuthError("jeton trop ancien")
    if not isinstance(claims.get("nonce"), str) or not hmac.compare_digest(claims["nonce"], nonce):
        raise GoogleAuthError("nonce incorrect")
    sub = claims.get("sub")
    if not isinstance(sub, str) or not 1 <= len(sub) <= 255:
        raise GoogleAuthError("identifiant Google absent")
    if claims.get("email_verified") is not True:
        raise GoogleAuthError("adresse non vérifiée par Google")
    try:
        email = clean_email(claims.get("email"))
    except ValidationError:
        raise GoogleAuthError("adresse invalide") from None

    def safe_name(value, fallback: str) -> str:
        try:
            return clean_name(value, "Nom")
        except ValidationError:
            return fallback

    return {
        "sub": sub,
        "email": email,
        "firstName": safe_name(claims.get("given_name"), "Étudiant"),
        "lastName": safe_name(claims.get("family_name"), "StageConnect"),
    }


# --- routes ------------------------------------------------------------------------------------------

@auth_bp.get("/google/start")
def google_start():
    cfg = current_app.config
    if not cfg["GOOGLE_ENABLED"]:
        return redirect(_frontend("/login", error="google_unavailable"), code=302)
    if limiter.retry_after(f"google:start:{_client_ip()}", *START_PER_IP):
        return redirect(_frontend("/login", error="google_failed"), code=302)
    limiter.register(f"google:start:{_client_ip()}", START_PER_IP[1])

    state, nonce, verifier = secrets.token_urlsafe(32), secrets.token_urlsafe(32), secrets.token_urlsafe(64)
    query = urlencode(
        {
            "client_id": cfg["GOOGLE_CLIENT_ID"],
            "redirect_uri": f"{cfg['API_PUBLIC_URL']}/api/auth/google/callback",
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "nonce": nonce,
            "code_challenge": _b64url(hashlib.sha256(verifier.encode()).digest()),
            "code_challenge_method": "S256",
            "prompt": "select_account",
        }
    )
    response = redirect(f"{GOOGLE_AUTH_URL}?{query}", code=302)
    _set_flow_cookie(
        response, FLOW_COOKIE, _sign({"purpose": "oauth", "state": state, "nonce": nonce, "verifier": verifier}, FLOW_TTL), FLOW_TTL
    )
    audit("GOOGLE_START")
    return response


def _link_or_find_user(identity: dict):
    """Compte correspondant à l'identité Google, rattaché si besoin ; None si c'est une nouvelle personne."""
    now = datetime.now(timezone.utc)
    user = prisma.user.find_unique(where={"googleId": identity["sub"]})
    if user is not None:
        return user

    existing = prisma.user.find_unique(where={"email": identity["email"]})
    if existing is None:
        return None
    if existing.googleId and existing.googleId != identity["sub"]:
        raise GoogleAuthError("compte déjà rattaché à une autre identité Google")

    updates: dict = {"googleId": identity["sub"]}
    if existing.emailVerifiedAt is None:
        # Pré-détournement (CWE-287) : quelqu'un a pu créer ce compte avec un mot de passe à lui, sans jamais
        # prouver cette adresse. Google la prouve maintenant : on retire ce mot de passe et on coupe ses sessions.
        updates.update({"emailVerifiedAt": now, "passwordHash": None, "tokenVersion": {"increment": 1}})
        audit("GOOGLE_LINKED_PASSWORD_REMOVED", user_id=existing.id, entity_type="User", entity_id=existing.id)
    else:
        audit("GOOGLE_LINKED", user_id=existing.id, entity_type="User", entity_id=existing.id)
    return prisma.user.update(where={"id": existing.id}, data=updates)


@auth_bp.get("/google/callback")
def google_callback():
    if not current_app.config["GOOGLE_ENABLED"]:
        return redirect(_frontend("/login", error="google_unavailable"), code=302)
    if limiter.retry_after(f"google:callback:{_client_ip()}", *CALLBACK_PER_IP):
        return _failure("trop_de_tentatives")
    limiter.register(f"google:callback:{_client_ip()}", CALLBACK_PER_IP[1])

    flow = _verify(request.cookies.get(FLOW_COOKIE), "oauth")
    if flow is None:
        return _failure("flux_absent_ou_expire")
    state = request.args.get("state", "")
    if not isinstance(state, str) or not hmac.compare_digest(state, flow["state"]):
        return _failure("state_incorrect")
    if request.args.get("error"):  # l'étudiant a refusé ou fermé la fenêtre Google
        return _failure("refus_utilisateur", error="google_denied")
    code = request.args.get("code", "")
    if not 10 <= len(code) <= 2048:
        return _failure("code_invalide")

    try:
        identity = _validate_claims(_exchange_code(code, flow["verifier"]), flow["nonce"])
        init_db()
        user = _link_or_find_user(identity)
    except GoogleAuthError as exc:
        return _failure(str(exc)[:80])

    if user is None:
        # Première visite : il manque le matricule et l'acceptation des conditions, qu'un compte Google ne donne pas
        response = redirect(_frontend("/auth/google/complete"), code=302)
        ticket = _sign({"purpose": "signup", **identity}, SIGNUP_TTL)
        _set_flow_cookie(response, SIGNUP_COOKIE, ticket, SIGNUP_TTL)
        _clear_flow_cookie(response, FLOW_COOKIE)
        audit("GOOGLE_SIGNUP_STARTED")
        return response

    if user.status != "ACTIVE":
        return _failure("compte_inactif", user_id=user.id)
    profile = load_student_profile(user.id)
    if profile is None:
        return _failure("pas_un_compte_etudiant", user_id=user.id)

    prisma.user.update(where={"id": user.id}, data={"lastLoginAt": datetime.now(timezone.utc)})
    # Session dans un cookie HttpOnly ; le navigateur est renvoyé vers l'application, qui récupère ensuite
    # le profil et le jeton CSRF avec ce cookie (/auth/session).
    token, _ = create_session_token(user.id, user.role, user.tokenVersion, False)
    response = redirect(_frontend("/auth/google/done"), code=302)
    set_session_cookie(response, token, False)
    _clear_flow_cookie(response, FLOW_COOKIE)
    audit("GOOGLE_LOGIN", user_id=user.id, entity_type="User", entity_id=user.id)
    return response


@auth_bp.get("/google/pending")
def google_pending():
    ticket = _verify(request.cookies.get(SIGNUP_COOKIE), "signup")
    if ticket is None:
        return jsonify({"error": "Aucune inscription Google en cours."}), 404
    return jsonify({"email": ticket["email"], "firstName": ticket["firstName"], "lastName": ticket["lastName"]}), 200


@auth_bp.post("/google/complete")
def google_complete():
    data = require_json_object(request.get_json(silent=True))
    ticket = _verify(request.cookies.get(SIGNUP_COOKIE), "signup")
    if ticket is None:
        return jsonify({"error": "Inscription Google expirée. Recommencez la connexion avec Google."}), 400

    ip_key = f"register:ip:{_client_ip()}"
    if limiter.retry_after(ip_key, *REGISTER_PER_IP):
        return jsonify({"error": "Trop de tentatives. Réessayez plus tard."}), 429
    limiter.register(ip_key, REGISTER_PER_IP[1])

    if data.get("acceptedTerms") is not True:
        raise ValidationError("Vous devez accepter les conditions d'utilisation et la politique de confidentialité.")
    first_name = clean_name(data.get("firstName", ticket["firstName"]), "Prénom")
    last_name = clean_name(data.get("lastName", ticket["lastName"]), "Nom")
    matricule = clean_matricule(data.get("matricule"))
    phone = clean_phone(data.get("phone"))
    level = clean_text(data.get("level"), "Niveau", 80)

    init_db()
    taken = {"error": "Impossible de créer le compte avec ces informations."}
    if prisma.user.find_unique(where={"googleId": ticket["sub"]}) or prisma.user.find_unique(where={"email": ticket["email"]}):
        return jsonify(taken), 409
    if prisma.student.find_first(where={"matricule": matricule}) is not None:
        return jsonify(taken), 409

    user = prisma.user.create(
        data={
            "email": ticket["email"],
            "googleId": ticket["sub"],
            "emailVerifiedAt": datetime.now(timezone.utc),  # adresse vérifiée par Google
            "role": "STUDENT",
            "student": {
                "create": {"firstName": first_name, "lastName": last_name, "matricule": matricule, "phone": phone, "level": level}
            },
            "consents": {
                "create": [{"type": kind, "version": current_app.config["CONSENT_VERSION"]} for kind in ("TERMS", "PRIVACY")]
            },
        }
    )
    audit("GOOGLE_SIGNUP", user_id=user.id, entity_type="User", entity_id=user.id)
    response = _session_response(user, load_student_profile(user.id), 201)
    _clear_flow_cookie(response, SIGNUP_COOKIE)
    return response
