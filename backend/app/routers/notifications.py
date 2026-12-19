from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.deps import get_current_user
from app.core.errors import fail
from app.db.base import utcnow
from app.db.session import get_db
from app.models.entities import Notification, User
from app.schemas import NotificationListResponse, OkResponse, STANDARD_ERROR_RESPONSES, UnreadCountResponse
from app.services.notifications import sync_due_reminders

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get(
    "",
    response_model=NotificationListResponse,
    summary="List in-app notifications and sync due reminders",
    responses={401: STANDARD_ERROR_RESPONSES[401]},
)
def list_notifications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sync_due_reminders(db, user)
    rows = db.query(Notification).filter_by(user_id=user.id).order_by(Notification.created_at.desc(), Notification.id.desc()).limit(50).all()
    unread = sum(1 for r in rows if not r.is_read)
    return {
        "unread_count": unread,
        "items": [
            {
                "id": n.id,
                "type": n.type,
                "title": n.title,
                "body": n.body,
                "link": n.link,
                "is_read": n.is_read,
                "read_at": n.read_at.isoformat() if n.read_at else None,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in rows
        ],
    }


@router.get(
    "/unread-count",
    response_model=UnreadCountResponse,
    summary="Get unread notification count",
    responses={401: STANDARD_ERROR_RESPONSES[401]},
)
def unread_notification_count(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    count = db.query(Notification).filter_by(user_id=user.id, is_read=False).count()
    return {"unread_count": count}


@router.post(
    "/{notification_id}/read",
    response_model=OkResponse,
    summary="Mark a single notification as read",
    responses={401: STANDARD_ERROR_RESPONSES[401], 404: STANDARD_ERROR_RESPONSES[404]},
)
def mark_notification_read(
    notification_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    n = db.get(Notification, notification_id)
    if not n or n.user_id != user.id:
        fail(404, "Notification not found")
    n.is_read = True
    n.read_at = utcnow()
    db.commit()
    return {"ok": True}


@router.post(
    "/read-all",
    response_model=OkResponse,
    summary="Mark all notifications as read",
    responses={401: STANDARD_ERROR_RESPONSES[401]},
)
def mark_all_notifications_read(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    now = utcnow()
    db.query(Notification).filter_by(user_id=user.id, is_read=False).update({"is_read": True, "read_at": now})
    db.commit()
    return {"ok": True}
