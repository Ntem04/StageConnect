"""Envoi d'e-mails via l'API transactionnelle de Brevo (SMTP non utilisé : pas de connexion bloquante)."""

import logging
import threading

import httpx
from flask import current_app

_log = logging.getLogger("stageconnect.mail")
BREVO_URL = "https://api.brevo.com/v3/smtp/email"


class MailError(RuntimeError):
    """Envoi impossible. Le message ne contient jamais la clé d'API ni le corps de la réponse."""


def mask_email(address: str) -> str:
    """a***@exemple.cm : les journaux ne gardent pas les adresses complètes (RGPD)."""
    local, _, domain = address.partition("@")
    return f"{local[:1]}***@{domain}"


def _deliver(config: dict, to_email: str, subject: str, html_body: str, text_body: str) -> None:
    if config["MAIL_MODE"] == "console":
        # Développement seulement (refusé au démarrage en production) : le lien s'affiche dans le terminal
        _log.warning("E-MAIL (mode console) à %s | %s\n%s", to_email, subject, text_body)
        return

    payload = {
        "sender": {"name": config["MAIL_FROM_NAME"], "email": config["MAIL_FROM_EMAIL"]},
        "to": [{"email": to_email}],
        "subject": subject,
        "htmlContent": html_body,
        "textContent": text_body,
    }
    headers = {"api-key": config["BREVO_API_KEY"], "accept": "application/json", "content-type": "application/json"}
    try:
        response = httpx.post(BREVO_URL, headers=headers, json=payload, timeout=10.0)
    except httpx.HTTPError:
        raise MailError("Brevo injoignable") from None  # pas de détail : l'exception d'origine peut citer l'en-tête
    if response.status_code >= 300:
        raise MailError(f"Brevo a répondu HTTP {response.status_code}")


def send_email(to_email: str, subject: str, html_body: str, text_body: str) -> None:
    """Envoie sans jamais lever d'erreur vers l'appelant : un e-mail raté ne doit pas casser la requête."""
    cfg = current_app.config
    snapshot = {key: cfg[key] for key in ("MAIL_MODE", "BREVO_API_KEY", "MAIL_FROM_EMAIL", "MAIL_FROM_NAME")}

    def run() -> None:
        try:
            _deliver(snapshot, to_email, subject, html_body, text_body)
        except Exception as exc:  # noqa: BLE001
            _log.error("Envoi d'e-mail impossible vers %s : %s", mask_email(to_email), exc)

    if cfg["MAIL_BACKGROUND"] and snapshot["MAIL_MODE"] == "brevo":
        threading.Thread(target=run, daemon=True).start()
    else:
        run()
