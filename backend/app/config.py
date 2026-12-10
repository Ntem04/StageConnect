import logging
import os
import secrets
from datetime import timedelta

from dotenv import load_dotenv

load_dotenv()

_log = logging.getLogger("stageconnect.config")

# Valeurs d'exemple ou triviales : jamais acceptées comme clé de signature en production
_WEAK_SECRETS = {
    "",
    "secret",
    "changeme",
    "change-me",
    "dev-only-insecure-secret-change-me",
    "change-me-with-a-strong-random-64-char-secret",
}


class ConfigError(RuntimeError):
    """Configuration dangereuse : le serveur refuse de démarrer plutôt que de s'exposer."""


def _load_jwt_secret(env: str) -> str:
    secret = os.getenv("JWT_SECRET", "").strip()
    weak = secret.lower() in _WEAK_SECRETS or len(secret) < 32
    if not weak:
        return secret
    if env == "development":
        # Clé aléatoire propre à ce processus : aucune valeur par défaut connue de tous (CWE-798)
        _log.warning("JWT_SECRET absent ou faible : clé temporaire, les sessions s'arrêtent au redémarrage.")
        return secrets.token_urlsafe(48)
    raise ConfigError(
        "JWT_SECRET doit contenir au moins 32 caractères aléatoires hors développement. "
        "Générer une clé : python -c \"import secrets; print(secrets.token_urlsafe(64))\""
    )


def _load_cors_origins(env: str) -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:4173")
    origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    if env != "development":
        for origin in origins:
            if origin == "*" or not origin.startswith("https://"):
                raise ConfigError(f"CORS_ORIGINS : origine non sûre hors développement : {origin!r}")
    elif "*" in origins:
        raise ConfigError("CORS_ORIGINS ne doit jamais contenir « * ».")
    return origins


def _load_frontend_url(env: str) -> str:
    """Adresse publique du site : les liens des e-mails en partent, jamais de l'en-tête Host (injection)."""
    url = os.getenv("FRONTEND_URL", "http://localhost:5173" if env == "development" else "").strip().rstrip("/")
    if env != "development" and not url.startswith("https://"):
        raise ConfigError("FRONTEND_URL doit être une adresse https:// hors développement (liens des e-mails).")
    return url


def _load_api_public_url(env: str) -> str:
    """Adresse publique de l'API : base de l'adresse de retour que Google rappelle après la connexion."""
    default = f"http://localhost:{os.getenv('PORT', '5000')}" if env == "development" else ""
    url = os.getenv("API_PUBLIC_URL", default).strip().rstrip("/")
    if env != "development" and not url.startswith("https://"):
        raise ConfigError("API_PUBLIC_URL doit être une adresse https:// hors développement (retour de Google).")
    return url


def _load_google_enabled() -> bool:
    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
    if bool(client_id) != bool(client_secret):
        raise ConfigError("GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET vont ensemble : il en manque un.")
    return bool(client_id and client_secret)


def _load_mail_mode(env: str) -> str:
    mode = os.getenv("MAIL_MODE", "console" if env == "development" else "brevo").strip().lower()
    if mode not in ("console", "brevo"):
        raise ConfigError("MAIL_MODE doit valoir console ou brevo.")
    if mode == "console" and env != "development":
        # Le mode console écrit les liens de réinitialisation dans les journaux
        raise ConfigError("MAIL_MODE=console est réservé au développement.")
    if mode == "brevo" and not (os.getenv("BREVO_API_KEY", "").strip() and os.getenv("MAIL_FROM_EMAIL", "").strip()):
        raise ConfigError("BREVO_API_KEY et MAIL_FROM_EMAIL sont requis pour envoyer des e-mails (MAIL_MODE=brevo).")
    return mode


if os.getenv("COOKIE_SAMESITE", "Strict").strip().capitalize() not in ("Strict", "Lax"):
    # « None » enverrait la session depuis n'importe quel site : refusé
    raise ConfigError("COOKIE_SAMESITE doit valoir Strict ou Lax.")


class Config:
    """Configuration centralisée du backend Flask StageConnect (échec fermé par défaut)."""

    # Production par défaut : le mode debug (console Werkzeug = exécution de code à distance,
    # CWE-489) n'est actif que si FLASK_ENV=development est écrit explicitement.
    ENV: str = os.getenv("FLASK_ENV", "production").strip().lower()
    DEBUG: bool = ENV == "development"
    HOST: str = os.getenv("HOST", "127.0.0.1")
    PORT: int = int(os.getenv("PORT", "5000"))

    JWT_SECRET: str = _load_jwt_secret(ENV)
    JWT_ALGORITHM: str = "HS256"
    JWT_ISSUER: str = "stageconnect-api"
    JWT_EXPIRES: timedelta = timedelta(
        minutes=max(5, min(int(os.getenv("JWT_EXPIRES_MINUTES", "120")), 24 * 60))
    )

    # « Se souvenir de moi » : session plus longue (jours), toujours révocable via tokenVersion
    JWT_REMEMBER_EXPIRES: timedelta = timedelta(days=max(1, min(int(os.getenv("JWT_REMEMBER_DAYS", "7")), 30)))

    # Cookie de session : HttpOnly toujours (illisible par JavaScript, donc par une faille XSS),
    # Secure et préfixe __Host- hors développement (HTTPS obligatoire, pas de domaine partagé),
    # SameSite=Strict par défaut (jamais envoyé depuis un autre site : première barrière CSRF).
    COOKIE_SECURE: bool = ENV != "development"
    COOKIE_NAME: str = "__Host-sc_session" if ENV != "development" else "sc_session"
    COOKIE_SAMESITE: str = os.getenv("COOKIE_SAMESITE", "Strict").strip().capitalize()

    # Limite générale par adresse (requêtes par minute), en plus des limites de connexion
    API_RATE_LIMIT: tuple[int, int] = (max(30, int(os.getenv("API_RATE_LIMIT_REQUESTS", "300"))), 60)

    # Version des textes juridiques acceptés à l'inscription (preuve de consentement RGPD)
    CONSENT_VERSION: str = os.getenv("CONSENT_VERSION", "2026-12")

    # Connexion Google (OAuth 2.0 / OpenID Connect, flux « code » côté serveur). Le secret client n'existe
    # que dans backend/.env : jamais dans le frontend, dans une adresse ou dans git.
    GOOGLE_ENABLED: bool = _load_google_enabled()
    GOOGLE_CLIENT_ID: str = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    GOOGLE_CLIENT_SECRET: str = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
    API_PUBLIC_URL: str = _load_api_public_url(ENV)

    # Messagerie (Brevo). La clé d'API n'existe que dans backend/.env : jamais dans le frontend ni dans git.
    MAIL_MODE: str = _load_mail_mode(ENV)
    BREVO_API_KEY: str = os.getenv("BREVO_API_KEY", "").strip()
    MAIL_FROM_EMAIL: str = os.getenv("MAIL_FROM_EMAIL", "").strip()
    MAIL_FROM_NAME: str = os.getenv("MAIL_FROM_NAME", "StageConnect").strip()
    MAIL_BACKGROUND: bool = True  # envoi dans un fil séparé : une panne de Brevo ne bloque pas la requête
    FRONTEND_URL: str = _load_frontend_url(ENV)
    VERIFY_TOKEN_TTL: timedelta = timedelta(hours=24)
    RESET_TOKEN_TTL: timedelta = timedelta(minutes=30)
    # Si vrai, la connexion est refusée tant que l'adresse e-mail n'est pas vérifiée
    REQUIRE_VERIFIED_EMAIL: bool = os.getenv("REQUIRE_VERIFIED_EMAIL", "false").strip().lower() == "true"

    CORS_ORIGINS: list[str] = _load_cors_origins(ENV)

    # Nombre de proxys de confiance devant l'API (Nginx = 1) : nécessaire pour lire la vraie
    # adresse du client et appliquer la limitation des tentatives. 0 = aucun.
    TRUSTED_PROXY_COUNT: int = int(os.getenv("TRUSTED_PROXY_COUNT", "0"))

    MAX_CONTENT_LENGTH: int = 5 * 1024 * 1024  # 5 Mo max par requête/upload (CWE-400)

    # Dossier des fichiers envoyés (photos…) : hors de la racine web, jamais servi tel quel
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "").strip() or os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads"
    )
