import logging

from flask import Flask, jsonify, request
from werkzeug.exceptions import HTTPException

from ..validation import ValidationError
from .ratelimit import limiter

_log = logging.getLogger("stageconnect.errors")


def register_security_hooks(app: Flask) -> None:
    """En-têtes HTTP OWASP/ANSSI et réponses d'erreurs JSON sans fuite de stacktrace."""

    safe_methods = {"GET", "HEAD", "OPTIONS"}

    @app.before_request
    def guard_api_request():
        if not request.path.startswith("/api/"):
            return None

        # Limite générale par adresse : freine le scan, le bourrage et le déni de service (CWE-770)
        limit, window = app.config["API_RATE_LIMIT"]
        key = f"api:ip:{request.remote_addr or 'inconnue'}"
        wait = limiter.retry_after(key, limit, window)
        if wait:
            response = jsonify({"error": "Trop de requêtes. Réessayez dans un instant."})
            response.status_code = 429
            response.headers["Retry-After"] = str(wait)
            return response
        limiter.register(key, window)

        # Écriture depuis un autre site : refusée même avant d'examiner la session (CWE-352).
        # Les navigateurs envoient toujours Origin sur une écriture ; son absence = client non navigateur.
        if request.method not in safe_methods:
            origin = request.headers.get("Origin")
            if origin is not None and origin not in app.config["CORS_ORIGINS"]:
                return jsonify({"error": "Requête refusée."}), 403
        return None

    @app.after_request
    def apply_security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        response.headers["Cross-Origin-Resource-Policy"] = "same-site"
        # API JSON : aucune ressource à charger, aucune intégration possible
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
        response.headers.setdefault("Cache-Control", "no-store")
        if not app.debug:
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains; preload"
            )
        return response

    @app.errorhandler(ValidationError)
    def handle_validation_error(exc: ValidationError):
        return jsonify({"error": str(exc)}), 400

    @app.errorhandler(HTTPException)
    def handle_http_exception(exc: HTTPException):
        return jsonify({"error": exc.description or exc.name}), exc.code

    @app.errorhandler(Exception)
    def handle_unexpected_exception(exc: Exception):
        # Détail dans les journaux du serveur seulement, jamais dans la réponse (CWE-209)
        _log.exception("Erreur inattendue : %s", type(exc).__name__)
        return jsonify({"error": "Erreur interne du serveur."}), 500
