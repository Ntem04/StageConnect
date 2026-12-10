"""Journal d'audit en base (OWASP A09, CWE-778) : qui a fait quoi, quand, depuis quelle adresse hachée."""

import hashlib
import hmac
import logging

from flask import current_app, request

from .db import init_db, prisma

_log = logging.getLogger("stageconnect.audit")


def _ip_hash() -> str:
    """Adresse IP hachée avec la clé du serveur : on peut relier des actions sans conserver l'IP (RGPD)."""
    ip = request.remote_addr or "inconnue"
    return hmac.new(current_app.config["JWT_SECRET"].encode(), ip.encode(), hashlib.sha256).hexdigest()[:32]


def audit(action: str, *, user_id: str | None = None, entity_type: str | None = None, entity_id: str | None = None) -> None:
    """Enregistre un événement de sécurité. N'interrompt jamais la requête si l'écriture échoue."""
    _log.info("%s user=%s entity=%s/%s", action, user_id, entity_type, entity_id)
    try:
        init_db()
        prisma.auditlog.create(
            data={
                "actorId": user_id,
                "action": action,
                "entityType": entity_type,
                "entityId": entity_id,
                "ipHash": _ip_hash(),
            }
        )
    except Exception:  # noqa: BLE001 : un journal en panne ne doit pas bloquer l'utilisateur
        _log.exception("Écriture du journal d'audit impossible (%s)", action)
