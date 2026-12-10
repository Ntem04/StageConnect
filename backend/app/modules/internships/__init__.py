from datetime import datetime, timezone

from flask import Blueprint, jsonify, request

from ...db import init_db, prisma
from ...serializers import serialize_offer
from ...validation import clean_id, clean_text

internships_bp = Blueprint("internships", __name__)

_OFFER_INCLUDE = {"company": True, "city": True, "domain": True}
MAX_PAGE_SIZE = 100


def _int_arg(name: str, default: int, minimum: int, maximum: int) -> int:
    try:
        value = int(request.args.get(name, default))
    except (TypeError, ValueError):
        return default
    return max(minimum, min(value, maximum))


@internships_bp.get("/")
def list_internships():
    query = clean_text(request.args.get("query"), "Recherche", 100)
    limit = _int_arg("limit", 50, 1, MAX_PAGE_SIZE)  # jamais toute la table (CWE-770)
    page = _int_arg("page", 1, 1, 10_000)

    # Seules les offres publiées et encore ouvertes sont visibles
    where: dict = {"status": "PUBLISHED", "deadline": {"gte": datetime.now(timezone.utc)}}
    if query:
        where["OR"] = [
            {"title": {"contains": query, "mode": "insensitive"}},
            {"description": {"contains": query, "mode": "insensitive"}},
        ]

    init_db()
    offers = prisma.offer.find_many(
        where=where,
        include=_OFFER_INCLUDE,
        order={"createdAt": "desc"},
        take=limit,
        skip=(page - 1) * limit,
    )
    return jsonify([serialize_offer(offer) for offer in offers]), 200


@internships_bp.get("/<offer_id>")
def get_internship(offer_id: str):
    offer_id = clean_id(offer_id, "Offre")
    init_db()
    offer = prisma.offer.find_unique(where={"id": offer_id}, include=_OFFER_INCLUDE)
    # Une offre fermée ou masquée n'existe pas pour le public (CWE-639)
    if not offer or offer.status != "PUBLISHED":
        return jsonify({"error": "Offre introuvable."}), 404
    return jsonify(serialize_offer(offer)), 200
