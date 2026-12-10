"""Validation stricte des entrées (OWASP A03, CWE-20). Les messages sont destinés à l'utilisateur."""

import re
from typing import Any
from urllib.parse import urlparse

EMAIL_RE = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s.]{2,24}$")
MATRICULE_RE = re.compile(r"^[A-Za-z0-9-]{5,20}$")
# Lettres (accents compris), espaces, apostrophes, points et traits d'union
NAME_RE = re.compile(r"^[^\W\d_](?:[^\W\d_]|[' .-]){0,79}$")
PHONE_RE = re.compile(r"^\+?\d[\d ().-]{5,19}$")
UUID_RE = re.compile(r"^[A-Za-z0-9-]{8,64}$")

PASSWORD_MIN = 12  # recommandation ANSSI
PASSWORD_MAX = 128  # borne le coût du hachage (CWE-400)


class ValidationError(ValueError):
    """Entrée refusée. Le message peut être renvoyé tel quel au client."""


def require_json_object(payload: Any) -> dict:
    if not isinstance(payload, dict):
        raise ValidationError("Corps de requête JSON invalide.")
    return payload


def clean_text(
    value: Any,
    label: str,
    max_len: int,
    *,
    required: bool = False,
) -> str | None:
    if value is None or value == "":
        if required:
            raise ValidationError(f"{label} : champ requis.")
        return None
    if not isinstance(value, str):
        raise ValidationError(f"{label} : texte attendu.")
    text = value.strip()
    if not text:
        if required:
            raise ValidationError(f"{label} : champ requis.")
        return None
    if len(text) > max_len:
        raise ValidationError(f"{label} : {max_len} caractères maximum.")
    if any(ord(ch) < 32 and ch not in "\n\r\t" for ch in text):
        raise ValidationError(f"{label} : caractères non autorisés.")
    return text


def clean_name(value: Any, label: str) -> str:
    text = clean_text(value, label, 80, required=True)
    assert text is not None
    if not NAME_RE.match(text):
        raise ValidationError(f"{label} : caractères non autorisés.")
    return text


def clean_email(value: Any) -> str:
    text = clean_text(value, "Adresse e-mail", 254, required=True)
    assert text is not None
    email = text.lower()
    if not EMAIL_RE.match(email):
        raise ValidationError("Adresse e-mail invalide.")
    return email


def clean_matricule(value: Any, *, required: bool = True) -> str | None:
    text = clean_text(value, "Matricule", 20, required=required)
    if text is None:
        return None
    if not MATRICULE_RE.match(text):
        raise ValidationError("Matricule invalide (5 à 20 caractères : lettres, chiffres, tirets).")
    return text.upper()


def clean_phone(value: Any) -> str | None:
    text = clean_text(value, "Téléphone", 20)
    if text is not None and not PHONE_RE.match(text):
        raise ValidationError("Numéro de téléphone invalide.")
    return text


def clean_password(value: Any, label: str = "Mot de passe") -> str:
    if not isinstance(value, str):
        raise ValidationError(f"{label} : texte attendu.")
    if len(value) > PASSWORD_MAX:
        raise ValidationError(f"{label} : {PASSWORD_MAX} caractères maximum.")
    if (
        len(value) < PASSWORD_MIN
        or not re.search(r"[a-z]", value)
        or not re.search(r"[A-Z]", value)
        or not re.search(r"\d", value)
    ):
        raise ValidationError(
            f"{label} : au moins {PASSWORD_MIN} caractères avec une majuscule, une minuscule et un chiffre."
        )
    return value


def clean_https_url(value: Any, label: str) -> str | None:
    """Lien saisi par l'utilisateur : HTTPS uniquement (refuse javascript:, data:, http:)."""
    text = clean_text(value, label, 300)
    if text is None:
        return None
    parsed = urlparse(text)
    if parsed.scheme != "https" or not parsed.netloc or parsed.username or parsed.password:
        raise ValidationError(f"{label} : adresse HTTPS valide requise.")
    return text


def clean_string_list(value: Any, label: str, *, max_items: int, max_len: int) -> list[str]:
    if value is None:
        return []
    if not isinstance(value, list) or len(value) > max_items:
        raise ValidationError(f"{label} : {max_items} éléments maximum.")
    items: list[str] = []
    for entry in value:
        text = clean_text(entry, label, max_len)
        if text:
            items.append(text)
    return items


def clean_id(value: Any, label: str = "Identifiant") -> str:
    if not isinstance(value, str) or not UUID_RE.match(value.strip()):
        raise ValidationError(f"{label} invalide.")
    return value.strip()


def clean_bool(value: Any, default: bool) -> bool:
    """Un vrai booléen, jamais « false » interprété comme vrai (bool("false") vaut True)."""
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    raise ValidationError("Valeur booléenne attendue.")
