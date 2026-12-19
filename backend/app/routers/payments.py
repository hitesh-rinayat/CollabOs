from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.deps import get_current_user, require_role
from app.core.errors import fail
from app.db.session import get_db
from app.models.entities import Campaign, Collaboration, PaymentRecord, User
from app.routers.collaborations import get_participant_collab
from app.schemas import (
    PaymentCreateRequest,
    PaymentListResponse,
    PaymentMutationResponse,
    PaymentOverviewResponse,
    PaymentSummaryOut,
    PaymentUpdateRequest,
    STANDARD_ERROR_RESPONSES,
)
from app.services.notifications import create_notification
from app.services.payments import compute_payment_summary
from app.services.workflow import log_activity

router = APIRouter(tags=["payments"])


@router.get(
    "/collaborations/{collab_id}/payments",
    response_model=PaymentListResponse,
    summary="List payment tracker entries and summary for a collaboration",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def list_collab_payments(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = get_participant_collab(db, collab_id, user)
    rows = (
        db.query(PaymentRecord)
        .filter_by(collaboration_id=collab_id)
        .order_by(PaymentRecord.created_at.asc(), PaymentRecord.id.asc())
        .all()
    )
    return {
        "summary": compute_payment_summary(db, col),
        "items": [
            {
                "id": p.id,
                "collaboration_id": p.collaboration_id,
                "kind": p.kind,
                "amount": p.amount,
                "due_date": p.due_date.isoformat() if p.due_date else None,
                "paid_on": p.paid_on.isoformat() if p.paid_on else None,
                "transaction_reference": p.transaction_reference,
                "invoice_status": p.invoice_status,
                "note": p.note,
                "recorded_by": p.recorded_by,
            }
            for p in rows
        ],
    }


@router.get(
    "/collaborations/{collab_id}/payment-summary",
    response_model=PaymentSummaryOut,
    summary="Get computed payment tracker summary for a collaboration",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def get_payment_summary(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = get_participant_collab(db, collab_id, user)
    return compute_payment_summary(db, col)


@router.post(
    "/collaborations/{collab_id}/payments",
    response_model=PaymentMutationResponse,
    summary="Record a payment entry (Brand only, tracker only)",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def create_payment_record(
    collab_id: int,
    payload: PaymentCreateRequest,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    col = get_participant_collab(db, collab_id, user)
    p = PaymentRecord(
        collaboration_id=col.id,
        kind=payload.kind,
        amount=payload.amount,
        due_date=payload.due_date,
        paid_on=payload.paid_on,
        transaction_reference=payload.transaction_reference or None,
        invoice_status=payload.invoice_status,
        note=payload.note or None,
        recorded_by=user.id,
    )
    db.add(p)
    db.flush()
    log_activity(db, user.id, "collaboration", col.id, "payment_recorded", None, None, {"amount": payload.amount, "kind": payload.kind})
    create_notification(
        db,
        col.creator_id,
        "payment_update",
        f"Payment record updated (₹{payload.amount:,})",
        f"Brand recorded a {payload.kind} payment of ₹{payload.amount:,}.",
        f"/creator/collaborations/{col.id}?tab=payments",
    )
    db.commit()
    db.refresh(p)
    return {"id": p.id, "ok": True, "summary": compute_payment_summary(db, col)}


@router.put(
    "/payments/{payment_id}",
    response_model=PaymentMutationResponse,
    summary="Update payment status or acknowledge invoice receipt",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def update_payment_record(
    payment_id: int,
    payload: PaymentUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = db.get(PaymentRecord, payment_id)
    if not p:
        fail(404, "Payment record not found")
    col = get_participant_collab(db, p.collaboration_id, user)

    if user.role == "brand":
        if payload.paid_on is not None:
            p.paid_on = payload.paid_on
        if payload.transaction_reference is not None:
            p.transaction_reference = payload.transaction_reference
        if payload.invoice_status is not None:
            p.invoice_status = payload.invoice_status
        if payload.note is not None:
            p.note = payload.note
    else:
        if payload.paid_on is not None or payload.transaction_reference is not None:
            fail(403, "Only the brand can record payment disbursements; creators can update invoice status or acknowledge receipt.")
        if payload.invoice_status is not None:
            p.invoice_status = payload.invoice_status
        if payload.note is not None:
            p.note = payload.note

    other_id = col.creator_id if user.id == col.brand_id else col.brand_id
    other_role = "creator" if other_id == col.creator_id else "brand"
    create_notification(
        db,
        other_id,
        "payment_update",
        "Payment status updated",
        f"Payment record #{p.id} (₹{p.amount:,}) invoice status: {p.invoice_status}.",
        f"/{other_role}/collaborations/{col.id}?tab=payments",
    )
    db.commit()
    return {"id": p.id, "ok": True, "summary": compute_payment_summary(db, col)}


@router.get(
    "/payments/overview",
    response_model=PaymentOverviewResponse,
    summary="Get tracked payments / earnings overview across all collaborations",
    responses={401: STANDARD_ERROR_RESPONSES[401]},
)
def payments_overview(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(Collaboration)
    if user.role == "brand":
        q = q.filter_by(brand_id=user.id)
    else:
        q = q.filter_by(creator_id=user.id)
    collabs = q.order_by(Collaboration.updated_at.desc()).all()
    items = []
    total_agreed = 0
    total_paid = 0
    total_outstanding = 0
    for col in collabs:
        summary = compute_payment_summary(db, col)
        camp = db.get(Campaign, col.campaign_id)
        total_agreed += summary["agreed_amount"]
        total_paid += summary["paid_amount"]
        total_outstanding += summary["outstanding_balance"]
        items.append(
            {
                "collaboration_id": col.id,
                "campaign_title": camp.title if camp else f"Collaboration #{col.id}",
                "status": col.status,
                "is_sample": col.is_sample,
                **summary,
            }
        )
    return {
        "totals": {
            "agreed": total_agreed,
            "paid": total_paid,
            "outstanding": total_outstanding,
        },
        "disclaimer": "CollabOS AI tracks payments recorded by users. It does not process or transfer money.",
        "items": items,
    }
