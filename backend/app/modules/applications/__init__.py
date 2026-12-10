from datetime import datetime, timezone

from flask import Blueprint, g, jsonify, request

from ...db import init_db, prisma
from ...middleware import require_auth
from ...serializers import serialize_application
from ...validation import ValidationError, clean_id, clean_text, require_json_object

applications_bp = Blueprint("applications", __name__)

_OFFER_INCLUDE = {"company": True, "city": True, "domain": True}


def _current_student():
    return prisma.student.find_unique(where={"userId": g.current_user_id})


@applications_bp.get("/")
@require_auth
def list_applications():
    init_db()
    student = _current_student()
    if not student:
        return jsonify([]), 200
    items = prisma.application.find_many(
        where={"studentId": student.id},
        include={"offer": {"include": _OFFER_INCLUDE}},
        order={"appliedAt": "desc"},
        take=200,
    )
    return jsonify([serialize_application(item) for item in items]), 200


@applications_bp.post("/")
@require_auth
def create_application():
    data = require_json_object(request.get_json(silent=True))
    offer_id = clean_id(data.get("internshipId"), "Identifiant de l'offre")
    cover_letter = clean_text(data.get("coverLetter"), "Lettre de motivation", 5000)

    init_db()
    student = _current_student()
    if not student:
        return jsonify({"error": "Profil étudiant introuvable."}), 404

    # On ne postule qu'à une offre publiée et encore ouverte (CWE-639, CWE-840)
    offer = prisma.offer.find_unique(where={"id": offer_id})
    if offer is None or offer.status != "PUBLISHED":
        return jsonify({"error": "Offre introuvable."}), 404
    deadline = offer.deadline
    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=timezone.utc)
    if deadline < datetime.now(timezone.utc):
        raise ValidationError("Les candidatures pour cette offre sont closes.")

    existing = prisma.application.find_unique(
        where={"offerId_studentId": {"offerId": offer_id, "studentId": student.id}}
    )
    if existing:
        return jsonify({"error": "Vous avez déjà postulé à cette offre."}), 409

    created = prisma.application.create(
        data={"offerId": offer_id, "studentId": student.id, "coverLetter": cover_letter},
        include={"offer": {"include": _OFFER_INCLUDE}},
    )
    return jsonify(serialize_application(created)), 201


@applications_bp.delete("/<application_id>")
@require_auth
def withdraw_application(application_id: str):
    application_id = clean_id(application_id, "Candidature")
    init_db()
    student = _current_student()
    if not student:
        return jsonify({"error": "Profil étudiant introuvable."}), 404

    # Une candidature d'un autre étudiant répond « introuvable », pas « interdit » (CWE-639)
    record = prisma.application.find_unique(where={"id": application_id})
    if not record or record.studentId != student.id:
        return jsonify({"error": "Candidature introuvable."}), 404

    prisma.application.delete(where={"id": application_id})
    return jsonify({"message": "Candidature retirée."}), 200
