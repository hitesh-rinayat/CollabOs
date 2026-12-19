from datetime import timedelta
from sqlalchemy.orm import Session
from app.db.base import utcnow
from app.models.entities import Collaboration, Deliverable, Notification, PaymentRecord, User


def create_notification(
    db: Session,
    user_id: int,
    notif_type: str,
    title: str,
    body: str,
    link: str,
) -> Notification:
    user = db.get(User, user_id)
    prefs = (user.notification_prefs or {}) if user else {}
    if not prefs.get("in_app_enabled", True):
        return Notification(user_id=user_id, type=notif_type, title=title, body=body, link=link, is_read=True)
    n = Notification(
        user_id=user_id,
        type=notif_type,
        title=title,
        body=body,
        link=link,
        is_read=False,
    )
    db.add(n)
    return n


def sync_due_reminders(db: Session, user: User) -> None:
    """Create in-app reminders for 48h upcoming deliverable deadlines and overdue payments without duplicating."""
    now = utcnow()
    soon = now + timedelta(hours=48)
    prefs = user.notification_prefs or {}

    if prefs.get("deadline_reminders", True):
        collabs = (
            db.query(Collaboration)
            .filter(
                (Collaboration.brand_id == user.id) | (Collaboration.creator_id == user.id),
                Collaboration.status.in_(["accepted", "in_production", "revision_requested"]),
            )
            .all()
        )
        for collab in collabs:
            due_deliverables = (
                db.query(Deliverable)
                .filter(
                    Deliverable.collaboration_id == collab.id,
                    Deliverable.due_date.isnot(None),
                    Deliverable.status != "approved",
                )
                .all()
            )
            for d in due_deliverables:
                due = d.due_date
                if due and due.tzinfo is None:
                    due = due.replace(tzinfo=now.tzinfo)
                if due and now <= due <= soon:
                    link = f"/{user.role}/collaborations/{collab.id}"
                    title = f"Upcoming deadline: {d.type.replace('_', ' ').upper()}"
                    exists = (
                        db.query(Notification)
                        .filter_by(user_id=user.id, type="deadline_upcoming", title=title, link=link)
                        .first()
                    )
                    if not exists:
                        create_notification(
                            db,
                            user.id,
                            "deadline_upcoming",
                            title,
                            f"Deliverable '{d.description or d.type}' is due within 48 hours.",
                            link,
                        )

    if prefs.get("payment_reminders", True):
        collabs = (
            db.query(Collaboration)
            .filter((Collaboration.brand_id == user.id) | (Collaboration.creator_id == user.id))
            .all()
        )
        for collab in collabs:
            payments = db.query(PaymentRecord).filter_by(collaboration_id=collab.id).all()
            paid_sum = sum(p.amount for p in payments if p.paid_on is not None)
            outstanding = max(0, (collab.agreed_amount or 0) - paid_sum)
            if outstanding <= 0:
                continue
            for p in payments:
                if p.paid_on is None and p.due_date is not None:
                    due = p.due_date
                    if due.tzinfo is None:
                        due = due.replace(tzinfo=now.tzinfo)
                    if due < now:
                        link = f"/{user.role}/collaborations/{collab.id}"
                        title = f"Overdue payment reminder (₹{p.amount:,})"
                        exists = (
                            db.query(Notification)
                            .filter_by(user_id=user.id, type="payment_overdue", title=title, link=link)
                            .first()
                        )
                        if not exists:
                            create_notification(
                                db,
                                user.id,
                                "payment_overdue",
                                title,
                                f"A tracked {p.kind} payment of ₹{p.amount:,} has passed its due date.",
                                link,
                            )
    db.commit()
