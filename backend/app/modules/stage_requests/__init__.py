from flask import Blueprint, jsonify, request

from ...middleware import require_auth
from ...validation import clean_text, require_json_object

stage_requests_bp = Blueprint("stage_requests", __name__)


@stage_requests_bp.post("/pdf")
@require_auth
def generate_stage_letter_pdf():
    data = require_json_object(request.get_json(silent=True))
    clean_text(data.get("companyName"), "Entreprise", 120, required=True)
    clean_text(data.get("studentName"), "Nom de l'étudiant", 160, required=True)
    # Génération réelle du PDF à écrire. Quand elle le sera, ne jamais insérer du texte saisi dans
    # un modèle HTML sans l'échapper (injection), et renvoyer Content-Type: application/pdf.
    return jsonify({"error": "La génération du PDF n'est pas encore disponible."}), 501
