"""Fausse base en mémoire qui imite les appels Prisma utilisés par l'API (tests uniquement)."""

import uuid
from datetime import datetime, timezone
from types import SimpleNamespace


class Row(SimpleNamespace):
    def model_dump(self):
        return dict(vars(self))


class Table:
    def __init__(self, db, defaults=None):
        self.db = db
        self.rows: list[Row] = []
        self.defaults = defaults or {}

    # --- filtres -------------------------------------------------------------------------
    def _match(self, row, where):
        for key, expected in (where or {}).items():
            if key == "OR":
                if not any(self._match(row, clause) for clause in expected):
                    return False
            elif key == "offerId_studentId":
                if not (row.offerId == expected["offerId"] and row.studentId == expected["studentId"]):
                    return False
            elif isinstance(expected, dict):
                value = getattr(row, key, None)
                if "contains" in expected and expected["contains"].lower() not in str(value).lower():
                    return False
                if "gte" in expected and not (value is not None and value >= expected["gte"]):
                    return False
            elif getattr(row, key, None) != expected:
                return False
        return True

    # --- lecture -------------------------------------------------------------------------
    def find_unique(self, where, include=None):
        return self.find_first(where=where, include=include)

    def find_first(self, where=None, include=None):
        found = next((r for r in self.rows if self._match(r, where)), None)
        return self.db.attach(self, found, include)

    def find_many(self, where=None, include=None, order=None, take=None, skip=0):
        found = [r for r in self.rows if self._match(r, where)][skip:]
        if take is not None:
            found = found[:take]
        return [self.db.attach(self, r, include) for r in found]

    def count(self, where=None):
        return len([r for r in self.rows if self._match(r, where)])

    # --- écriture ------------------------------------------------------------------------
    def create(self, data, include=None):
        data = dict(data)
        nested = data.pop("student", None)
        consents = data.pop("consents", None)
        row = Row(id=str(uuid.uuid4()), **{**self.defaults, **data})
        self.rows.append(row)
        if nested:
            self.db.student.create({**nested["create"], "userId": row.id})
        for consent in (consents or {}).get("create", []):
            self.db.consent.create({**consent, "userId": row.id})
        return self.db.attach(self, row, include or {"student": True})

    def _apply(self, row, data):
        for key, value in data.items():
            if isinstance(value, dict) and "increment" in value:
                setattr(row, key, getattr(row, key) + value["increment"])
            else:
                setattr(row, key, value)

    def update(self, where, data):
        row = next((r for r in self.rows if self._match(r, where)), None)
        self._apply(row, data)
        return row

    def update_many(self, where, data):
        matching = [r for r in self.rows if self._match(r, where)]
        for row in matching:
            self._apply(row, data)
        return len(matching)  # comme Prisma : nombre de lignes modifiées

    def upsert(self, where, data):
        row = next((r for r in self.rows if self._match(r, where)), None)
        if row is None:
            return self.create(data["create"])
        self._apply(row, data["update"])
        return row

    def delete(self, where):
        row = next((r for r in self.rows if self._match(r, where)), None)
        self.rows.remove(row)
        return row


class FakePrisma:
    def __init__(self):
        now = datetime.now(timezone.utc)
        self.user = Table(
            self,
            {"status": "ACTIVE", "tokenVersion": 0, "role": "STUDENT", "passwordHash": None,
             "failedLoginCount": 0, "lockedUntil": None, "lastLoginAt": None, "passwordChangedAt": None,
             "emailVerifiedAt": None, "googleId": None},
        )
        self.onetimetoken = Table(self, {"usedAt": None, "createdAt": now})
        self.auditlog = Table(self, {"createdAt": now, "entityType": None, "entityId": None, "ipHash": None})
        self.consent = Table(self, {"acceptedAt": now})
        self.student = Table(
            self,
            {
                "firstName": "", "lastName": "", "phone": None, "major": None, "level": None, "bio": None,
                "avatarUrl": None, "githubUrl": None, "linkedinUrl": None, "portfolioUrl": None,
                "cvUrl": None, "matricule": None,
            },
        )
        self.offer = Table(self, {"createdAt": now})
        self.application = Table(self, {"status": "PENDING", "appliedAt": now})
        self.project = Table(self, {"category": "WEB", "createdAt": now, "technologies": [], "repoUrl": None, "demoUrl": None, "imageUrl": None})
        self.notification = Table(self, {"isRead": False, "category": "SYSTEM", "createdAt": now, "actionLabel": None, "actionRoute": None})
        self.notificationpreference = Table(
            self,
            {"emailEnabled": True, "platformEnabled": True, "smsEnabled": False, "frequency": "IMMEDIATE",
             "applicationUpdates": True, "newOffersAlert": True, "securityAlerts": True},
        )

    def is_connected(self):
        return True

    def connect(self):
        pass

    def reset(self):
        for table in vars(self).values():
            if isinstance(table, Table):
                table.rows.clear()

    def attach(self, table, row, include):
        if row is None or not include:
            return row
        if table is self.user and "student" in include:
            row.student = self.student.find_first({"userId": row.id}, include=include["student"].get("include") if isinstance(include["student"], dict) else None)
        if table is self.student:
            row.school, row.city = None, None
            row.projects = [r for r in self.project.rows if r.studentId == row.id]
            row.skills = []
        if table is self.application and "offer" in include:
            row.offer = self.offer.find_first({"id": row.offerId})
        return row
