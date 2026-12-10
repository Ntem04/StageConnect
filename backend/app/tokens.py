"""Jetons à usage unique (vérification d'e-mail, réinitialisation de mot de passe).

Le jeton envoyé par e-mail n'est jamais stocké : seul son haché SHA-256 l'est, comme pour un mot de passe.
Une fuite de la base ne permet donc pas de réinitialiser un compte (CWE-640).
"""

import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from .db import init_db, prisma


def _hash(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def issue_token(user_id: str, token_type: str, ttl: timedelta) -> str:
    init_db()
    now = datetime.now(timezone.utc)
    # Un seul lien valable à la fois par type : demander un nouveau lien invalide les précédents
    prisma.onetimetoken.update_many(
        where={"userId": user_id, "type": token_type, "usedAt": None},
        data={"usedAt": now},
    )
    raw = secrets.token_urlsafe(32)  # 256 bits d'aléa
    prisma.onetimetoken.create(
        data={"userId": user_id, "type": token_type, "tokenHash": _hash(raw), "expiresAt": now + ttl}
    )
    return raw


def consume_token(raw: object, token_type: str) -> str | None:
    """Identifiant de l'utilisateur si le jeton est valide, inutilisé et non expiré ; sinon None."""
    if not isinstance(raw, str) or not 20 <= len(raw) <= 100:
        return None
    init_db()
    record = prisma.onetimetoken.find_unique(where={"tokenHash": _hash(raw)})
    now = datetime.now(timezone.utc)
    if record is None or record.type != token_type or record.usedAt is not None:
        return None
    expires = record.expiresAt if record.expiresAt.tzinfo else record.expiresAt.replace(tzinfo=timezone.utc)
    if expires <= now:
        return None
    # Marquage atomique : deux requêtes simultanées avec le même lien ne passent pas toutes les deux
    claimed = prisma.onetimetoken.update_many(where={"id": record.id, "usedAt": None}, data={"usedAt": now})
    return record.userId if claimed == 1 else None
