from flask import Blueprint, g, jsonify, request

from ...db import init_db, prisma
from ...middleware import require_auth
from ...services import load_student_profile
from ...validation import (
    ValidationError,
    clean_https_url,
    clean_matricule,
    clean_name,
    clean_phone,
    clean_text,
    require_json_object,
)

students_bp = Blueprint("students", __name__)


@students_bp.patch("/me")
@require_auth
def update_my_profile():
    data = require_json_object(request.get_json(silent=True))
    init_db()
    student = prisma.student.find_unique(where={"userId": g.current_user_id})
    if student is None:
        return jsonify({"error": "Profil étudiant introuvable."}), 404

    # Liste blanche de champs : rien d'autre ne peut être modifié (CWE-915)
    fields: dict = {}
    if "firstName" in data:
        fields["firstName"] = clean_name(data["firstName"], "Prénom")
    if "lastName" in data:
        fields["lastName"] = clean_name(data["lastName"], "Nom")
    if "phone" in data:
        fields["phone"] = clean_phone(data["phone"])
    if "level" in data:
        fields["level"] = clean_text(data["level"], "Niveau", 80)
    if "fieldOfStudy" in data:
        fields["major"] = clean_text(data["fieldOfStudy"], "Filière", 120)
    if "bio" in data:
        fields["bio"] = clean_text(data["bio"], "Biographie", 2000)
    for key in ("githubUrl", "linkedinUrl", "portfolioUrl"):
        if key in data:
            fields[key] = clean_https_url(data[key], "Lien")

    # Le matricule identifie l'étudiant : il se renseigne une fois, puis ne change plus,
    # pour qu'on ne puisse pas prendre celui d'un autre (CWE-290).
    if "matricule" in data:
        new_matricule = clean_matricule(data["matricule"], required=False)
        if new_matricule and new_matricule != student.matricule:
            if student.matricule:
                raise ValidationError("Le matricule ne peut pas être modifié. Contactez votre établissement.")
            if prisma.student.find_first(where={"matricule": new_matricule}) is not None:
                raise ValidationError("Ce matricule ne peut pas être utilisé.")
            fields["matricule"] = new_matricule

    if fields:
        prisma.student.update(where={"userId": g.current_user_id}, data=fields)
    return jsonify(load_student_profile(g.current_user_id)), 200
