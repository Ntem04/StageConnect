from .db import init_db, prisma
from .serializers import serialize_student

_STUDENT_INCLUDE = {
    "school": True,
    "city": True,
    "projects": True,
    "skills": {"include": {"skill": True}},
}


def load_student_profile(user_id: str) -> dict | None:
    """Profil de l'étudiant au format du frontend, ou None si le compte n'a pas de profil étudiant."""
    init_db()
    user = prisma.user.find_unique(
        where={"id": user_id},
        include={"student": {"include": _STUDENT_INCLUDE}},
    )
    if user is None or user.student is None:
        return None
    student = user.student
    skills = [link.skill.name for link in (student.skills or []) if link.skill]
    return serialize_student(user, student, skills=skills, projects_count=len(student.projects or []))
