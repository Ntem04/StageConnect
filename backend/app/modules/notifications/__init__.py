from flask import Blueprint, g, jsonify, request

from ...db import init_db, prisma
from ...middleware import require_auth
from ...serializers import (
    FREQUENCY_CODES,
    serialize_notification,
    serialize_preferences,
)
from ...validation import ValidationError, clean_bool, clean_id, require_json_object

notifications_bp = Blueprint("notifications", __name__)

_PREFERENCE_FLAGS = (
    ("emailEnabled", True),
    ("platformEnabled", True),
    ("smsEnabled", False),
    ("applicationUpdates", True),
    ("newOffersAlert", True),
    ("securityAlerts", True),
)


@notifications_bp.get("/")
@require_auth
def list_notifications():
    init_db()
    items = prisma.notification.find_many(
        where={"userId": g.current_user_id},
        order={"createdAt": "desc"},
        take=200,
    )
    return jsonify([serialize_notification(item) for item in items]), 200


@notifications_bp.patch("/<notification_id>/read")
@require_auth
def mark_as_read(notification_id: str):
    notification_id = clean_id(notification_id, "Notification")
    init_db()
    notif = prisma.notification.find_unique(where={"id": notification_id})
    if not notif or notif.userId != g.current_user_id:
        return jsonify({"error": "Notification introuvable."}), 404
    prisma.notification.update(where={"id": notification_id}, data={"isRead": True})
    return jsonify({"message": "Notification lue."}), 200


@notifications_bp.post("/read-all")
@require_auth
def mark_all_as_read():
    init_db()
    prisma.notification.update_many(
        where={"userId": g.current_user_id, "isRead": False},
        data={"isRead": True},
    )
    return jsonify({"message": "Toutes les notifications ont été marquées comme lues."}), 200


@notifications_bp.get("/preferences")
@require_auth
def get_preferences():
    init_db()
    prefs = prisma.notificationpreference.upsert(
        where={"userId": g.current_user_id},
        data={"create": {"userId": g.current_user_id}, "update": {}},
    )
    return jsonify(serialize_preferences(prefs)), 200


@notifications_bp.put("/preferences")
@require_auth
def update_preferences():
    data = require_json_object(request.get_json(silent=True))
    values = {key: clean_bool(data.get(key), default) for key, default in _PREFERENCE_FLAGS}
    frequency = data.get("frequency", "immediate")
    if frequency not in FREQUENCY_CODES:
        raise ValidationError("Fréquence invalide.")
    values["frequency"] = FREQUENCY_CODES[frequency]

    init_db()
    prefs = prisma.notificationpreference.upsert(
        where={"userId": g.current_user_id},
        data={"create": {"userId": g.current_user_id, **values}, "update": values},
    )
    return jsonify(serialize_preferences(prefs)), 200
