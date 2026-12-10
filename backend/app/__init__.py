import logging

from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix

from .config import Config
from .middleware import register_security_hooks
from .modules.applications import applications_bp
from .modules.auth import auth_bp
from .modules.internships import internships_bp
from .modules.notifications import notifications_bp
from .modules.portfolio import portfolio_bp
from .modules.stage_requests import stage_requests_bp
from .modules.students import students_bp


def create_app(config_class: type[Config] = Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)
    app.url_map.strict_slashes = False  # /api/internships et /api/internships/ : pas de redirection 308

    logging.basicConfig(
        level=logging.DEBUG if app.debug else logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s : %(message)s",
    )
    # Ces bibliothèques écrivent en mode DEBUG le contenu complet des réponses de la base
    # (adresses, hachés de mots de passe…) et les en-têtes HTTP : jamais dans les journaux (CWE-532)
    for noisy in ("prisma", "httpx", "httpcore", "hpack", "asyncio"):
        logging.getLogger(noisy).setLevel(logging.WARNING)

    # Derrière Nginx : lit la vraie adresse du client, sans faire confiance à un en-tête forgeable
    proxies = app.config["TRUSTED_PROXY_COUNT"]
    if proxies > 0:
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=proxies, x_proto=proxies, x_host=proxies)  # type: ignore[method-assign]

    # Session en cookie : CORS avec identifiants, uniquement pour des origines listées une à une
    # (la configuration refuse « * »). Le jeton CSRF voyage dans un en-tête dédié.
    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
        allow_headers=["Content-Type", "X-CSRF-Token"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        max_age=600,
    )
    register_security_hooks(app)

    @app.get("/api/health")
    def healthcheck():
        return jsonify({"status": "ok", "service": "stageconnect-api"}), 200

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(students_bp, url_prefix="/api/students")
    app.register_blueprint(internships_bp, url_prefix="/api/internships")
    app.register_blueprint(applications_bp, url_prefix="/api/applications")
    app.register_blueprint(portfolio_bp, url_prefix="/api/portfolio")
    app.register_blueprint(stage_requests_bp, url_prefix="/api/stage-requests")
    app.register_blueprint(notifications_bp, url_prefix="/api/notifications")

    return app
