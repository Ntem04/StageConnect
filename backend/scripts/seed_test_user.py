"""Crée (ou réinitialise) un compte étudiant de test dans la base LOCALE.

Usage : .venv\\Scripts\\python scripts\\seed_test_user.py --email moi@exemple.cm [--matricule TEST2026A] [--send-verification]

Refuse de s'exécuter hors développement : un compte de test avec un mot de passe affiché dans un
terminal n'a rien à faire en production.
"""

import argparse
import secrets
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app  # noqa: E402
from app.config import Config  # noqa: E402
from app.db import init_db, prisma  # noqa: E402
from app.passwords import hash_password  # noqa: E402
from app.validation import ValidationError, clean_email, clean_matricule, clean_name, clean_password  # noqa: E402


def generate_password() -> str:
    # Aléatoire, 18 caractères, avec majuscule, minuscule et chiffre : respecte la règle des 12 caractères
    return "Sc-" + secrets.token_urlsafe(9) + "9aA"


def main() -> None:
    if Config.ENV != "development":
        sys.exit("Refusé : ce script ne s'exécute qu'avec FLASK_ENV=development.")

    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--email", required=True)
    parser.add_argument("--matricule", default="TEST2026A")
    parser.add_argument("--first", default="Dilane")
    parser.add_argument("--last", default="Ntem")
    parser.add_argument("--password", help="par défaut : un mot de passe aléatoire est généré")
    parser.add_argument("--send-verification", action="store_true", help="envoie l'e-mail de confirmation (selon MAIL_MODE)")
    args = parser.parse_args()

    try:
        email = clean_email(args.email)
        matricule = clean_matricule(args.matricule)
        first, last = clean_name(args.first, "Prénom"), clean_name(args.last, "Nom")
        password = clean_password(args.password) if args.password else generate_password()
    except ValidationError as exc:
        sys.exit(f"Entrée invalide : {exc}")

    app = create_app()
    with app.app_context():
        init_db()
        existing = prisma.user.find_unique(where={"email": email})
        if existing:
            prisma.user.update(
                where={"id": existing.id},
                data={
                    "passwordHash": hash_password(password),
                    "status": "ACTIVE",
                    "failedLoginCount": 0,
                    "lockedUntil": None,
                    "tokenVersion": {"increment": 1},  # coupe les sessions ouvertes
                },
            )
            user, action = existing, "réinitialisé"
        else:
            if prisma.student.find_first(where={"matricule": matricule}) is not None:
                sys.exit(f"Le matricule {matricule} est déjà utilisé par un autre compte.")
            user = prisma.user.create(
                data={
                    "email": email,
                    "passwordHash": hash_password(password),
                    "role": "STUDENT",
                    "student": {
                        "create": {
                            "firstName": first,
                            "lastName": last,
                            "matricule": matricule,
                            "level": "Licence 3",
                            "major": "Informatique",
                        }
                    },
                    "consents": {
                        "create": [
                            {"type": kind, "version": app.config["CONSENT_VERSION"]} for kind in ("TERMS", "PRIVACY")
                        ]
                    },
                }
            )
            action = "créé"

        print(f"Compte de test {action}.")
        print(f"  Identifiant (e-mail) : {email}")
        student = prisma.student.find_unique(where={"userId": user.id})
        print(f"  Identifiant (matricule) : {student.matricule if student else matricule}")
        print(f"  Mot de passe         : {password}")

        if args.send_verification:
            from app.modules.auth import _send_verification_email

            _send_verification_email(user.id, email, first)
            print(f"E-mail de confirmation demandé (mode : {app.config['MAIL_MODE']}).")


if __name__ == "__main__":
    main()
