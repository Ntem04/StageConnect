from prisma import Prisma

prisma = Prisma()


def init_db() -> None:
    """Connecte le client Prisma synchrone si non déjà connecté."""
    if not prisma.is_connected():
        prisma.connect()


def close_db() -> None:
    """Ferme proprement la connexion Prisma."""
    if prisma.is_connected():
        prisma.disconnect()
