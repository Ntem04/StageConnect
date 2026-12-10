import hashlib
import hmac
import uuid
from datetime import datetime, timezone
from functools import wraps
from typing import Callable

import jwt
from flask import current_app, g, jsonify, request

from ..db import init_db, prisma

SAFE_METHODS = frozenset({"GET", "HEAD", "OPTIONS"})
CSRF_HEADER = "X-CSRF-Token"


def csrf_token_for(jti: str) -> str:
    """Jeton CSRF lié à la session : se recalcule côté serveur, aucun stockage nécessaire."""
    return hmac.new(
        current_app.config["JWT_SECRET"].encode(), f"csrf:{jti}".encode(), hashlib.sha256
    ).hexdigest()


def _encode(user_id: str, role: str, token_version: int, remember: bool) -> tuple[str, str]:
    now = datetime.now(timezone.utc)
    lifetime = current_app.config["JWT_REMEMBER_EXPIRES"] if remember else current_app.config["JWT_EXPIRES"]
    jti = uuid.uuid4().hex
    payload = {
        "iss": current_app.config["JWT_ISSUER"],
        "sub": user_id,
        "role": role,
        "ver": token_version,
        "jti": jti,
        "iat": now,
        "exp": now + lifetime,
    }
    token = jwt.encode(payload, current_app.config["JWT_SECRET"], algorithm=current_app.config["JWT_ALGORITHM"])
    return token, jti


def create_access_token(user_id: str, role: str, token_version: int, remember: bool = False) -> str:
    return _encode(user_id, role, token_version, remember)[0]


def create_session_token(user_id: str, role: str, token_version: int, remember: bool = False) -> tuple[str, str]:
    """Jeton de session et jeton CSRF associé."""
    token, jti = _encode(user_id, role, token_version, remember)
    return token, csrf_token_for(jti)


def set_session_cookie(response, token: str, remember: bool) -> None:
    cfg = current_app.config
    response.set_cookie(
        cfg["COOKIE_NAME"],
        token,
        max_age=int(cfg["JWT_REMEMBER_EXPIRES"].total_seconds()) if remember else None,  # sinon : cookie de session
        httponly=True,
        secure=cfg["COOKIE_SECURE"],
        samesite=cfg["COOKIE_SAMESITE"],
        path="/",
    )


def clear_session_cookie(response) -> None:
    cfg = current_app.config
    response.delete_cookie(
        cfg["COOKIE_NAME"], path="/", secure=cfg["COOKIE_SECURE"], httponly=True, samesite=cfg["COOKIE_SAMESITE"]
    )


def _reject(message: str, status: int = 401):
    return jsonify({"error": message}), status


def require_auth(fn: Callable):
    """Exige une session valide (cookie), encore active en base, et un jeton CSRF pour les écritures.

    - Cookie HttpOnly : le jeton n'est jamais lisible par du JavaScript (CWE-922).
    - Version vérifiée en base : déconnexion, changement de mot de passe et suspension coupent la session
      immédiatement (CWE-613). Le rôle vient de la base, pas du jeton.
    - Jeton CSRF sur POST/PUT/PATCH/DELETE : une page tierce ne peut pas agir au nom de l'étudiant (CWE-352).
    """

    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = request.cookies.get(current_app.config["COOKIE_NAME"], "")
        if not token:
            return _reject("Authentification requise.")
        try:
            payload = jwt.decode(
                token,
                current_app.config["JWT_SECRET"],
                algorithms=[current_app.config["JWT_ALGORITHM"]],
                issuer=current_app.config["JWT_ISSUER"],
                options={"require": ["exp", "iat", "sub", "ver", "iss", "jti"]},
            )
        except jwt.PyJWTError:
            return _reject("Session invalide ou expirée.")

        subject, version, jti = payload.get("sub"), payload.get("ver"), payload.get("jti")
        if not isinstance(subject, str) or not isinstance(version, int) or not isinstance(jti, str):
            return _reject("Session invalide ou expirée.")

        init_db()
        user = prisma.user.find_unique(where={"id": subject})
        if user is None or user.status != "ACTIVE" or user.tokenVersion != version:
            return _reject("Session expirée ou révoquée.")

        csrf = csrf_token_for(jti)
        if request.method not in SAFE_METHODS and not hmac.compare_digest(request.headers.get(CSRF_HEADER, ""), csrf):
            return _reject("Requête refusée.", 403)

        g.current_user_id = user.id
        g.current_user_role = user.role
        g.current_csrf = csrf
        return fn(*args, **kwargs)

    return wrapper


def require_role(*allowed_roles: str):
    def decorator(fn: Callable):
        @wraps(fn)
        @require_auth
        def wrapper(*args, **kwargs):
            if g.current_user_role not in allowed_roles:
                return jsonify({"error": "Accès refusé pour ce rôle."}), 403
            return fn(*args, **kwargs)

        return wrapper

    return decorator
