"""Réponses de l'API au format attendu par le frontend, avec uniquement les champs utiles.

Jamais de `model_dump()` brut : il exposerait des identifiants internes et des champs non prévus
(OWASP API3, CWE-213), et ne correspond pas aux types du frontend.
"""

from datetime import datetime, timezone
from typing import Any

from flask import current_app

from .uploads import is_valid_avatar_key

TYPE_LABELS = {"ACADEMIC": "Académique", "PROFESSIONAL": "Professionnel", "VACATION": "Vacances"}
STATUS_LABELS = {
    "PENDING": "En attente",
    "REVIEWING": "Vue",
    "INTERVIEW": "En entretien",
    "ACCEPTED": "Acceptée",
    "REJECTED": "Refusée",
}
CATEGORY_LABELS = {"WEB": "Web", "MOBILE": "Mobile", "DATA": "Data", "SECURITY": "Sécurité", "OTHER": "Autre"}
CATEGORY_CODES = {label: code for code, label in CATEGORY_LABELS.items()}
NOTIFICATION_CATEGORIES = {
    "APPLICATION": "application",
    "OFFER": "offer",
    "PROFILE": "profile",
    "SYSTEM": "system",
}
FREQUENCY_LABELS = {"IMMEDIATE": "immediate", "DAILY": "daily", "WEEKLY": "weekly"}
FREQUENCY_CODES = {label: code for code, label in FREQUENCY_LABELS.items()}

_MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]


def _iso_date(value: datetime | None) -> str | None:
    return value.date().isoformat() if value else None


def serialize_student(user: Any, student: Any, *, skills: list[str] | None = None, projects_count: int = 0) -> dict:
    skills = skills or []
    full_name = f"{student.firstName} {student.lastName}".strip()
    school = getattr(student, "school", None)
    city = getattr(student, "city", None)

    links = []
    for platform, label, url in (
        ("github", "GitHub", student.githubUrl),
        ("linkedin", "LinkedIn", student.linkedinUrl),
        ("website", "Site web", student.portfolioUrl),
    ):
        if url:
            links.append({"id": f"{student.id}-{platform}", "label": label, "url": url, "platform": platform})

    personal_done = all([student.firstName, student.lastName, student.matricule, student.level])
    checklist = [
        {"key": "personal", "label": "Informations personnelles", "completed": personal_done},
        {"key": "skills", "label": "Compétences", "completed": bool(skills)},
        {"key": "projects", "label": "Projets", "completed": projects_count > 0},
        {"key": "cv", "label": "CV", "completed": bool(student.cvUrl)},
        {"key": "portfolio", "label": "Portfolio", "completed": bool(student.portfolioUrl)},
    ]
    done = sum(1 for item in checklist if item["completed"])

    profile = {
        "id": student.id,
        "firstName": student.firstName,
        "lastName": student.lastName,
        "fullName": full_name,
        "matricule": student.matricule or "",
        "email": user.email,
        "emailVerified": getattr(user, "emailVerifiedAt", None) is not None,
        "phone": student.phone or "",
        "level": student.level or "",
        "fieldOfStudy": student.major or "",
        "school": school.name if school else "",
        "city": city.name if city else "",
        "bio": student.bio or "",
        "completionRate": round(100 * done / len(checklist)),
        "checklist": checklist,
        "skills": skills,
        "links": links,
        "documents": [],
        "hasCv": bool(student.cvUrl),
    }
    avatar_key = student.avatarUrl
    if avatar_key and is_valid_avatar_key(avatar_key):
        base = current_app.config.get("API_PUBLIC_URL", "")
        profile["avatarUrl"] = f"{base}/api/students/avatar/{avatar_key}"
    return profile


def serialize_offer(offer: Any) -> dict:
    company = getattr(offer, "company", None)
    city = getattr(offer, "city", None)
    domain = getattr(offer, "domain", None)
    requirements = [line.strip() for line in (offer.requirements or "").splitlines() if line.strip()]
    data = {
        "id": offer.id,
        "title": offer.title,
        "company": company.name if company else "Entreprise confidentielle",
        "city": city.name if city else "",
        "type": TYPE_LABELS.get(str(offer.type), "Académique"),
        "duration": f"{offer.durationMonths} mois",
        "category": domain.name if domain else "",
        "description": offer.description,
        "requirements": requirements,
        "postedAt": _iso_date(offer.createdAt),
        "deadline": _iso_date(offer.deadline),
        "remote": str(offer.workMode) == "REMOTE",
    }
    if offer.stipendFcfa:
        data["stipend"] = f"{offer.stipendFcfa} FCFA"
    if company and company.logoUrl:
        data["logoUrl"] = company.logoUrl
    return data


def serialize_application(application: Any) -> dict:
    offer = application.offer
    offer_data = serialize_offer(offer)
    status = str(application.status)
    steps = [
        {"id": "sent", "label": "Candidature envoyée", "date": _iso_date(application.appliedAt), "completed": True},
        {"id": "review", "label": "Examen du dossier", "completed": status != "PENDING", "current": status == "REVIEWING"},
        {"id": "interview", "label": "Entretien", "completed": status in ("ACCEPTED", "REJECTED"), "current": status == "INTERVIEW"},
        {"id": "decision", "label": "Décision", "completed": status in ("ACCEPTED", "REJECTED"), "current": False},
    ]
    data = {
        "id": application.id,
        "internshipId": application.offerId,
        "position": offer_data["title"],
        "company": offer_data["company"],
        "city": offer_data["city"],
        "duration": offer_data["duration"],
        "type": offer_data["type"],
        "appliedAt": _iso_date(application.appliedAt),
        "status": STATUS_LABELS.get(status, "En attente"),
        "steps": steps,
    }
    if "logoUrl" in offer_data:
        data["logoUrl"] = offer_data["logoUrl"]
    return data


def serialize_project(project: Any) -> dict:
    data = {
        "id": project.id,
        "title": project.title,
        "category": CATEGORY_LABELS.get(str(project.category), "Autre"),
        "shortDescription": project.shortDescription,
        "fullDescription": project.description,
        "technologies": list(project.technologies or []),
        "createdAt": _iso_date(project.createdAt),
    }
    for key in ("imageUrl", "repoUrl", "demoUrl"):
        value = getattr(project, key, None)
        if value:
            data[key] = value
    return data


def _relative_time(created: datetime, now: datetime) -> tuple[str, str]:
    days = (now.date() - created.date()).days
    if days <= 0:
        return "Aujourd'hui", f"Aujourd'hui, {created:%H:%M}"
    label = f"{created.day} {_MONTHS[created.month - 1]} {created.year}"
    return ("Cette semaine" if days < 7 else "Plus ancien"), label


def serialize_notification(notification: Any) -> dict:
    created = notification.createdAt
    if created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    period, relative = _relative_time(created, datetime.now(timezone.utc))
    data = {
        "id": notification.id,
        "title": notification.title,
        "message": notification.message,
        "category": NOTIFICATION_CATEGORIES.get(str(notification.category), "system"),
        "period": period,
        "relativeTime": relative,
        "createdAt": created.isoformat(),
        "read": bool(notification.isRead),
    }
    if notification.actionLabel:
        data["actionLabel"] = notification.actionLabel
    if notification.actionRoute:
        data["actionRoute"] = notification.actionRoute
    return data


def serialize_preferences(prefs: Any) -> dict:
    return {
        "emailEnabled": prefs.emailEnabled,
        "platformEnabled": prefs.platformEnabled,
        "smsEnabled": prefs.smsEnabled,
        "frequency": FREQUENCY_LABELS.get(str(prefs.frequency), "immediate"),
        "applicationUpdates": prefs.applicationUpdates,
        "newOffersAlert": prefs.newOffersAlert,
        "securityAlerts": prefs.securityAlerts,
    }
