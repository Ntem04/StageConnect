"""Hachage des mots de passe avec bcrypt (OWASP A02, ANSSI), avec migration transparente.

bcrypt ignore tout ce qui dépasse 72 octets et refuse les octets nuls : deux mots de passe
identiques sur les 72 premiers octets auraient le même haché. On empreinte donc d'abord le mot
de passe avec SHA-256 (32 octets, encodés en base64 : 44 caractères) puis on passe le résultat à
bcrypt. Aucune longueur ni aucun caractère n'est perdu ou refusé.
"""

import base64
import hashlib
import os

import bcrypt
from werkzeug.security import check_password_hash

_BCRYPT_PREFIXES = ("$2a$", "$2b$", "$2y$")
_LEGACY_PREFIXES = ("scrypt:", "pbkdf2:")  # anciens hachés de Werkzeug, acceptés pour la migration


def _configured_rounds() -> int:
    requested = int(os.getenv("BCRYPT_ROUNDS", "12"))
    if os.getenv("FLASK_ENV", "production").strip().lower() == "development":
        return max(4, min(requested, 15))  # les tests peuvent descendre à 4 pour aller vite
    return max(12, min(requested, 15))  # jamais en dessous de 12 hors développement


BCRYPT_ROUNDS = _configured_rounds()


def _prepare(password: str) -> bytes:
    return base64.b64encode(hashlib.sha256(password.encode("utf-8")).digest())


def hash_password(password: str) -> str:
    return bcrypt.hashpw(_prepare(password), bcrypt.gensalt(rounds=BCRYPT_ROUNDS)).decode("ascii")


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        if stored_hash.startswith(_BCRYPT_PREFIXES):
            return bcrypt.checkpw(_prepare(password), stored_hash.encode("ascii"))
        if stored_hash.startswith(_LEGACY_PREFIXES):
            return check_password_hash(stored_hash, password)
    except (ValueError, TypeError):
        return False
    return False


def needs_rehash(stored_hash: str) -> bool:
    """Vrai pour un ancien format ou un coût bcrypt inférieur au coût actuel."""
    if not stored_hash.startswith(_BCRYPT_PREFIXES):
        return True
    try:
        return int(stored_hash[4:6]) < BCRYPT_ROUNDS
    except ValueError:
        return True


_dummy: str | None = None


def dummy_hash() -> str:
    """Haché factice : vérifier un compte inconnu coûte le même temps qu'un vrai compte (CWE-208)."""
    global _dummy
    if _dummy is None:
        _dummy = hash_password("mot-de-passe-factice-pour-egaliser-les-temps")
    return _dummy
