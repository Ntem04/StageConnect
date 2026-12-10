from flask import Blueprint, g, jsonify, request

from ...db import init_db, prisma
from ...middleware import require_auth
from ...serializers import CATEGORY_CODES, serialize_project
from ...validation import (
    ValidationError,
    clean_https_url,
    clean_id,
    clean_string_list,
    clean_text,
    require_json_object,
)

portfolio_bp = Blueprint("portfolio", __name__)

MAX_PROJECTS = 50


def _current_student():
    return prisma.student.find_unique(where={"userId": g.current_user_id})


def _project_fields(data: dict, *, partial: bool) -> dict:
    """Champs d'un projet validés. En modification, seuls les champs envoyés sont traités."""
    fields: dict = {}
    if not partial or "title" in data:
        fields["title"] = clean_text(data.get("title"), "Titre", 120, required=True)
    if not partial or "shortDescription" in data:
        fields["shortDescription"] = clean_text(
            data.get("shortDescription"), "Description courte", 300, required=True
        )
    if "fullDescription" in data:
        fields["description"] = clean_text(data["fullDescription"], "Description", 5000)
    elif not partial:
        fields["description"] = fields["shortDescription"]
    if "category" in data:
        code = CATEGORY_CODES.get(str(data["category"]))
        if code is None:
            raise ValidationError("Catégorie invalide.")
        fields["category"] = code
    if "technologies" in data:
        fields["technologies"] = clean_string_list(
            data["technologies"], "Technologies", max_items=20, max_len=40
        )
    for key in ("repoUrl", "demoUrl"):
        if key in data:
            fields[key] = clean_https_url(data[key], "Lien")
    return fields


@portfolio_bp.get("/projects")
@require_auth
def list_projects():
    init_db()
    student = _current_student()
    if not student:
        return jsonify([]), 200
    projects = prisma.project.find_many(
        where={"studentId": student.id},
        order={"createdAt": "desc"},
        take=MAX_PROJECTS,
    )
    return jsonify([serialize_project(project) for project in projects]), 200


@portfolio_bp.post("/projects")
@require_auth
def create_project():
    data = require_json_object(request.get_json(silent=True))
    fields = _project_fields(data, partial=False)

    init_db()
    student = _current_student()
    if not student:
        return jsonify({"error": "Profil étudiant introuvable."}), 404
    if prisma.project.count(where={"studentId": student.id}) >= MAX_PROJECTS:
        raise ValidationError(f"Limite de {MAX_PROJECTS} projets atteinte.")

    project = prisma.project.create(data={**fields, "studentId": student.id})
    return jsonify(serialize_project(project)), 201


def _owned_project(project_id: str):
    project_id = clean_id(project_id, "Projet")
    student = _current_student()
    project = prisma.project.find_unique(where={"id": project_id})
    # Le projet d'un autre étudiant répond « introuvable » (CWE-639)
    if not student or not project or project.studentId != student.id:
        return None
    return project


@portfolio_bp.patch("/projects/<project_id>")
@require_auth
def update_project(project_id: str):
    data = require_json_object(request.get_json(silent=True))
    fields = _project_fields(data, partial=True)
    init_db()
    project = _owned_project(project_id)
    if project is None:
        return jsonify({"error": "Projet introuvable."}), 404
    if fields:
        project = prisma.project.update(where={"id": project.id}, data=fields)
    return jsonify(serialize_project(project)), 200


@portfolio_bp.delete("/projects/<project_id>")
@require_auth
def delete_project(project_id: str):
    init_db()
    project = _owned_project(project_id)
    if project is None:
        return jsonify({"error": "Projet introuvable."}), 404
    prisma.project.delete(where={"id": project.id})
    return jsonify({"message": "Projet supprimé."}), 200
