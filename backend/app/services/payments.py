from sqlalchemy.orm import Session
from app.db.base import utcnow
from app.models.entities import Collaboration, PaymentRecord


def compute_payment_summary(db: Session, collab: Collaboration) -> dict:
    records = (
        db.query(PaymentRecord)
        .filter_by(collaboration_id=collab.id)
        .order_by(PaymentRecord.created_at.asc(), PaymentRecord.id.asc())
        .all()
    )
    agreed = collab.agreed_amount or 0
    paid_total = sum(r.amount for r in records if r.paid_on is not None)
    outstanding = max(0, agreed - paid_total)
    now = utcnow()

    has_overdue = False
    for r in records:
        if r.paid_on is None and r.due_date is not None and outstanding > 0:
            due = r.due_date
            if due.tzinfo is None:
                due = due.replace(tzinfo=now.tzinfo)
            if due < now:
                has_overdue = True
                break

    if agreed == 0:
        status = "fully_paid" if paid_total >= 0 and collab.compensation_type == "product" else "not_started"
    elif paid_total >= agreed:
        status = "fully_paid"
    elif has_overdue:
        status = "overdue"
    elif paid_total == 0:
        status = "not_started"
    elif any(r.kind == "advance" and r.paid_on is not None for r in records) and paid_total < agreed:
        # Advance paid or partially paid
        non_advance_paid = any(r.kind != "advance" and r.paid_on is not None for r in records)
        status = "partially_paid" if non_advance_paid else "advance_paid"
    else:
        status = "partially_paid"

    return {
        "agreed_amount": agreed,
        "advance_amount": collab.advance_amount or 0,
        "paid_amount": paid_total,
        "outstanding_balance": outstanding,
        "status": status,
        "records_count": len(records),
        "disclaimer": "CollabOS AI tracks payments recorded by users. It does not process or transfer money.",
    }
