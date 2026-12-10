"""Photos de profil : validation stricte, ré-encodage et stockage hors de la racine web.

- le type est déterminé par le contenu (Pillow), jamais par le nom ni l'en-tête envoyé (CWE-434) ;
- l'image est entièrement ré-encodée en WebP carré : métadonnées EXIF/GPS et contenu parasite supprimés ;
- le nom du fichier est aléatoire (128 bits) : aucune donnée de l'utilisateur dans le chemin (CWE-22).
"""

import io
import os
import re
import secrets
from pathlib import Path

from PIL import Image, ImageOps, UnidentifiedImageError

from .validation import ValidationError

AVATAR_SIZE = 256
MAX_AVATAR_BYTES = 2 * 1024 * 1024
MAX_SOURCE_SIDE = 6000  # au-delà : refus (bombe de décompression, CWE-409)
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
AVATAR_KEY_RE = re.compile(r"^[0-9a-f]{32}\.webp$")

Image.MAX_IMAGE_PIXELS = MAX_SOURCE_SIDE * MAX_SOURCE_SIDE


def process_avatar(raw: bytes) -> bytes:
    """Valide l'image reçue et renvoie un WebP carré 256×256 sans métadonnées."""
    if not raw:
        raise ValidationError("Fichier vide.")
    if len(raw) > MAX_AVATAR_BYTES:
        raise ValidationError("Image trop lourde (2 Mo maximum).")
    try:
        with Image.open(io.BytesIO(raw)) as probe:
            if probe.format not in ALLOWED_FORMATS:
                raise ValidationError("Format non pris en charge (JPG, PNG ou WebP).")
            if max(probe.size) > MAX_SOURCE_SIDE or min(probe.size) < 32:
                raise ValidationError("Dimensions d'image non valides.")
            probe.load()
            image = ImageOps.exif_transpose(probe)
            image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
    except ValidationError:
        raise
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        raise ValidationError("Image illisible ou corrompue.") from None

    image = ImageOps.fit(image, (AVATAR_SIZE, AVATAR_SIZE), method=Image.Resampling.LANCZOS)
    out = io.BytesIO()
    image.save(out, format="WEBP", quality=85, method=4)
    return out.getvalue()


def _directory(upload_dir: str) -> Path:
    path = Path(upload_dir).resolve() / "avatars"
    path.mkdir(parents=True, exist_ok=True)
    return path


def is_valid_avatar_key(key: str) -> bool:
    return isinstance(key, str) and AVATAR_KEY_RE.fullmatch(key) is not None


def save_avatar(upload_dir: str, data: bytes) -> str:
    key = f"{secrets.token_hex(16)}.webp"
    target = _directory(upload_dir) / key
    tmp = target.with_suffix(".tmp")
    tmp.write_bytes(data)
    os.replace(tmp, target)
    return key


def avatar_path(upload_dir: str, key: str) -> Path | None:
    if not is_valid_avatar_key(key):
        return None
    path = _directory(upload_dir) / key
    return path if path.is_file() else None


def delete_avatar(upload_dir: str, key: str | None) -> None:
    if key and is_valid_avatar_key(key):
        try:
            (_directory(upload_dir) / key).unlink(missing_ok=True)
        except OSError:
            pass
