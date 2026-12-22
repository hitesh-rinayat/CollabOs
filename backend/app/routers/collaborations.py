import base64
import binascii
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.deps import get_current_user, require_role
from app.core.errors import fail
from app.db.base import utcnow
from app.db.session import get_db
from app.models.entities import (
    ActivityLog,
    BrandProfile,
    Campaign,
    CampaignMetric,
    Collaboration,
    ContentSubmission,
    CreatorProfile,
    Deliverable,
    Feedback,
    Message,
    PaymentRecord,
    ReferenceMaterial,
    User,
)
from app.schemas.api_schemas import (
    DeliverableCreateUpdate,
    MessageCreateRequest,
    MetricCreateUpdateRequest,
    PaymentCreateRequest,
    PaymentUpdateRequest,
    PublishRecordRequest,
    ReferenceCreateRequest,
    SubmissionCommentRequest,
    SubmissionCreateRequest,
    SubmissionReviewRequest,
    TransitionRequest,
)
from app.services.notifications import create_notification
from app.services.payments import compute_payment_summary
from app.services.workflow import log_activity, transition_collaboration
from app.utils.serializers import (
    serialize_brand_profile,
    serialize_campaign,
    serialize_collaboration,
    serialize_creator_profile,
)

router = APIRouter(tags=["collaborations"])

ALLOWED_UPLOAD_EXTS = {".mp4", ".mov", ".webm", ".jpg", ".jpeg", ".png", ".pdf"}


def _get_participant_collab(db: Session, collab_id: int, user: User) -> Collaboration:
    collab = db.get(Collaboration, collab_id)
    if not collab:
        fail(404, "Collaboration not found")
    if user.id not in (collab.brand_id, collab.creator_id):
        fail(403, "You are not a participant in this collaboration")
    return collab


def _serialize_collab_full(db: Session, col: Collaboration) -> dict:
    data = serialize_collaboration(col)
    camp = db.get(Campaign, col.campaign_id)
    bp = db.query(BrandProfile).filter_by(user_id=col.brand_id).first()
    cp = db.query(CreatorProfile).filter_by(user_id=col.creator_id).first()
    data["campaign"] = serialize_campaign(camp, bp) if camp else None
    data["brand"] = serialize_brand_profile(bp, include_contact=False) if bp else None
    data["creator"] = serialize_creator_profile(cp, include_private=False) if cp else None
    data["payment_summary"] = compute_payment_summary(db, col)
    return data


@router.get("/collaborations")
def list_collaborations(
    status: str = "",
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Collaboration)
    if user.role == "brand":
        q = q.filter_by(brand_id=user.id)
    else:
        q = q.filter_by(creator_id=user.id)
    if status:
        q = q.filter_by(status=status)
    rows = q.order_by(Collaboration.updated_at.desc()).all()
    return {"items": [_serialize_collab_full(db, r) for r in rows], "total": len(rows)}


@router.get("/collaborations/{collab_id}")
def get_collaboration(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = _get_participant_collab(db, collab_id, user)
    return _serialize_collab_full(db, col)


@router.post("/collaborations/{collab_id}/transition")
def transition_collab_endpoint(
    collab_id: int,
    payload: TransitionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = _get_participant_collab(db, collab_id, user)
    result = transition_collaboration(
        db,
        col,
        user,
        payload.to_status,
        note=payload.note,
        publication_url=payload.publication_url,
        force_complete_note=payload.completion_note,
    )
    db.commit()
    db.refresh(col)
    return {"collaboration": _serialize_collab_full(db, col), "warnings": result["warnings"]}


@router.get("/collaborations/{collab_id}/activity")
def get_collab_activity(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_participant_collab(db, collab_id, user)
    rows = (
        db.query(ActivityLog)
        .filter_by(entity_type="collaboration", entity_id=collab_id)
        .order_by(ActivityLog.timestamp.desc(), ActivityLog.id.desc())
        .all()
    )
    actor_ids = {r.actor_id for r in rows}
    users = {u.id: u for u in db.query(User).filter(User.id.in_(actor_ids)).all()} if actor_ids else {}
    return {
        "items": [
            {
                "id": r.id,
                "actor_id": r.actor_id,
                "actor_name": users[r.actor_id].full_name if r.actor_id in users else "User",
                "actor_role": users[r.actor_id].role if r.actor_id in users else "",
                "action": r.action,
                "from_status": r.from_status,
                "to_status": r.to_status,
                "metadata": r.metadata_json,
                "timestamp": r.timestamp.isoformat() if r.timestamp else None,
            }
            for r in rows
        ]
    }


# --- Deliverables & References ---
@router.get("/collaborations/{collab_id}/deliverables")
def list_deliverables(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_participant_collab(db, collab_id, user)
    rows = db.query(Deliverable).filter_by(collaboration_id=collab_id).order_by(Deliverable.id.asc()).all()
    return {
        "items": [
            {
                "id": d.id,
                "collaboration_id": d.collaboration_id,
                "type": d.type,
                "description": d.description,
                "quantity": d.quantity,
                "due_date": d.due_date.isoformat() if d.due_date else None,
                "status": d.status,
            }
            for d in rows
        ]
    }


@router.post("/collaborations/{collab_id}/deliverables")
def add_deliverable(
    collab_id: int,
    payload: DeliverableCreateUpdate,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    col = _get_participant_collab(db, collab_id, user)
    d = Deliverable(
        collaboration_id=col.id,
        type=payload.type,
        description=payload.description,
        quantity=payload.quantity,
        due_date=payload.due_date,
        status=payload.status,
    )
    db.add(d)
    log_activity(db, user.id, "collaboration", col.id, "deliverable_added", None, None, {"type": payload.type})
    db.commit()
    db.refresh(d)
    return {
        "id": d.id,
        "collaboration_id": d.collaboration_id,
        "type": d.type,
        "description": d.description,
        "quantity": d.quantity,
        "due_date": d.due_date.isoformat() if d.due_date else None,
        "status": d.status,
    }


@router.put("/collaborations/{collab_id}/deliverables/{deliverable_id}")
def update_deliverable(
    collab_id: int,
    deliverable_id: int,
    payload: DeliverableCreateUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_participant_collab(db, collab_id, user)
    d = db.get(Deliverable, deliverable_id)
    if not d or d.collaboration_id != collab_id:
        fail(404, "Deliverable not found")
    if user.role == "brand":
        d.type = payload.type
        d.description = payload.description
        d.quantity = payload.quantity
        d.due_date = payload.due_date
    elif payload.status == "approved":
        fail(403, "Only the brand can approve a deliverable.")
    d.status = payload.status
    db.commit()
    return {
        "id": d.id,
        "collaboration_id": d.collaboration_id,
        "type": d.type,
        "description": d.description,
        "quantity": d.quantity,
        "due_date": d.due_date.isoformat() if d.due_date else None,
        "status": d.status,
    }


@router.get("/collaborations/{collab_id}/references")
def list_references(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_participant_collab(db, collab_id, user)
    rows = db.query(ReferenceMaterial).filter_by(collaboration_id=collab_id).order_by(ReferenceMaterial.created_at.desc()).all()
    return {
        "items": [
            {
                "id": r.id,
                "collaboration_id": r.collaboration_id,
                "title": r.title,
                "url": r.url,
                "notes": r.notes,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    }


@router.post("/collaborations/{collab_id}/references")
def add_reference(
    collab_id: int,
    payload: ReferenceCreateRequest,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    col = _get_participant_collab(db, collab_id, user)
    r = ReferenceMaterial(
        collaboration_id=col.id,
        title=payload.title,
        url=payload.url,
        notes=payload.notes,
        added_by=user.id,
    )
    db.add(r)
    log_activity(db, user.id, "collaboration", col.id, "reference_added", None, None, {"title": payload.title})
    db.commit()
    db.refresh(r)
    return {"id": r.id, "collaboration_id": r.collaboration_id, "title": r.title, "url": r.url, "notes": r.notes}


# --- Submissions & Feedback ---
@router.get("/collaborations/{collab_id}/submissions")
def list_submissions(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_participant_collab(db, collab_id, user)
    subs = (
        db.query(ContentSubmission)
        .filter_by(collaboration_id=collab_id)
        .order_by(ContentSubmission.version.desc())
        .all()
    )
    items = []
    for s in subs:
        fb_rows = db.query(Feedback).filter_by(submission_id=s.id).order_by(Feedback.created_at.asc()).all()
        author_ids = {f.author_id for f in fb_rows}
        authors = {u.id: u for u in db.query(User).filter(User.id.in_(author_ids)).all()} if author_ids else {}
        items.append(
            {
                "id": s.id,
                "collaboration_id": s.collaboration_id,
                "deliverable_id": s.deliverable_id,
                "version": s.version,
                "content_url": s.content_url,
                "has_file": bool(s.file_path),
                "file_name": s.file_name,
                "notes": s.notes,
                "status": s.status,
                "submitted_at": s.submitted_at.isoformat() if s.submitted_at else None,
                "reviewed_at": s.reviewed_at.isoformat() if s.reviewed_at else None,
                "feedback": [
                    {
                        "id": f.id,
                        "author_id": f.author_id,
                        "author_name": authors[f.author_id].full_name if f.author_id in authors else "User",
                        "author_role": authors[f.author_id].role if f.author_id in authors else "",
                        "kind": f.kind,
                        "body": f.body,
                        "rejection_reason": f.rejection_reason,
                        "created_at": f.created_at.isoformat() if f.created_at else None,
                    }
                    for f in fb_rows
                ],
            }
        )
    return {"items": items}


@router.post("/collaborations/{collab_id}/submissions")
def submit_content(
    collab_id: int,
    payload: SubmissionCreateRequest,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    col = _get_participant_collab(db, collab_id, user)
    if col.status not in ("accepted", "in_production", "revision_requested", "rejected"):
        fail(409, f"Cannot submit content while collaboration is in '{col.status}' status.")

    # Auto-move accepted -> in_production -> submitted cleanly if creator submits directly from accepted
    if col.status == "accepted":
        transition_collaboration(db, col, user, "in_production", note="Started production upon submission")

    stored_path = None
    stored_name = None
    if payload.file_base64:
        settings = get_settings()
        ext = Path(payload.file_name or "upload.bin").suffix.lower()
        if ext not in ALLOWED_UPLOAD_EXTS:
            fail(422, f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_UPLOAD_EXTS))}")
        max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
        max_encoded_chars = ((max_bytes + 2) // 3) * 4
        if len(payload.file_base64) > max_encoded_chars:
            fail(413, f"File exceeds maximum size of {settings.MAX_UPLOAD_MB} MB.")
        try:
            raw = base64.b64decode(payload.file_base64, validate=True)
        except binascii.Error:
            fail(422, "Invalid encoded file payload.")
        if len(raw) > max_bytes:
            fail(422, f"File exceeds maximum size of {settings.MAX_UPLOAD_MB} MB.")
        settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        safe_name = f"{uuid.uuid4().hex}{ext}"
        dest = settings.UPLOAD_DIR / safe_name
        dest.write_bytes(raw)
        stored_path = str(dest)
        stored_name = Path(payload.file_name or safe_name).name

    prev_max = (
        db.query(ContentSubmission)
        .filter_by(collaboration_id=col.id)
        .order_by(ContentSubmission.version.desc())
        .first()
    )
    next_ver = (prev_max.version + 1) if prev_max else 1

    sub = ContentSubmission(
        collaboration_id=col.id,
        deliverable_id=payload.deliverable_id,
        version=next_ver,
        content_url=payload.content_url or None,
        file_path=stored_path,
        file_name=stored_name,
        notes=payload.notes,
        status="submitted",
        submitted_at=utcnow(),
    )
    db.add(sub)
    db.flush()

    if payload.deliverable_id:
        d = db.get(Deliverable, payload.deliverable_id)
        if d and d.collaboration_id == col.id:
            d.status = "submitted"

    transition_collaboration(db, col, user, "submitted", note=f"Submitted version {next_ver}")
    log_activity(db, user.id, "collaboration", col.id, "submission_uploaded", None, "submitted", {"version": next_ver})
    db.commit()
    db.refresh(sub)
    return {"id": sub.id, "version": sub.version, "status": sub.status, "collaboration_status": col.status}


@router.get("/submissions/{submission_id}/file")
def download_submission_file(
    submission_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = db.get(ContentSubmission, submission_id)
    if not sub or not sub.file_path:
        fail(404, "Uploaded file not found")
    _get_participant_collab(db, sub.collaboration_id, user)
    p = Path(sub.file_path)
    if not p.exists():
        fail(404, "File no longer exists on server")
    return FileResponse(path=p, filename=sub.file_name or p.name)


@router.post("/submissions/{submission_id}/approve")
def approve_submission(
    submission_id: int,
    payload: SubmissionReviewRequest | None = None,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    sub = db.get(ContentSubmission, submission_id)
    if not sub:
        fail(404, "Submission not found")
    col = _get_participant_collab(db, sub.collaboration_id, user)
    if sub.status != "submitted":
        fail(409, f"Submission cannot be approved from status '{sub.status}'.")

    sub.status = "approved"
    sub.reviewed_at = utcnow()
    if sub.deliverable_id:
        d = db.get(Deliverable, sub.deliverable_id)
        if d:
            d.status = "approved"
    fb_text = (payload.feedback if payload and payload.feedback else "Submission approved for publication.")
    db.add(Feedback(submission_id=sub.id, author_id=user.id, kind="approval", body=fb_text))
    transition_collaboration(db, col, user, "approved", note=fb_text)
    db.commit()
    return {"ok": True, "submission_status": sub.status, "collaboration_status": col.status}


@router.post("/submissions/{submission_id}/request-revision")
def request_submission_revision(
    submission_id: int,
    payload: SubmissionReviewRequest,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    if not payload.feedback.strip():
        fail(422, "Feedback is required when requesting a revision.", {"feedback": "Please describe the requested changes."})
    sub = db.get(ContentSubmission, submission_id)
    if not sub:
        fail(404, "Submission not found")
    col = _get_participant_collab(db, sub.collaboration_id, user)
    if sub.status != "submitted":
        fail(409, f"Cannot request revision from submission status '{sub.status}'.")

    sub.status = "revision_requested"
    sub.reviewed_at = utcnow()
    db.add(Feedback(submission_id=sub.id, author_id=user.id, kind="revision_request", body=payload.feedback))
    transition_collaboration(db, col, user, "revision_requested", note=payload.feedback)
    db.commit()
    return {"ok": True, "submission_status": sub.status, "collaboration_status": col.status}


@router.post("/submissions/{submission_id}/reject")
def reject_submission(
    submission_id: int,
    payload: SubmissionReviewRequest,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    reason = (payload.reason or payload.feedback).strip()
    if not reason:
        fail(422, "A reason is required when rejecting a submission.", {"reason": "Rejection reason is required."})
    sub = db.get(ContentSubmission, submission_id)
    if not sub:
        fail(404, "Submission not found")
    col = _get_participant_collab(db, sub.collaboration_id, user)
    if sub.status != "submitted":
        fail(409, f"Cannot reject submission from status '{sub.status}'.")

    sub.status = "rejected"
    sub.reviewed_at = utcnow()
    db.add(Feedback(submission_id=sub.id, author_id=user.id, kind="rejection", body=reason, rejection_reason=reason))
    transition_collaboration(db, col, user, "rejected", note=reason)
    db.commit()
    return {"ok": True, "submission_status": sub.status, "collaboration_status": col.status}


@router.post("/submissions/{submission_id}/comments")
def comment_on_submission(
    submission_id: int,
    payload: SubmissionCommentRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = db.get(ContentSubmission, submission_id)
    if not sub:
        fail(404, "Submission not found")
    _get_participant_collab(db, sub.collaboration_id, user)
    fb = Feedback(submission_id=sub.id, author_id=user.id, kind="comment", body=payload.body)
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return {"id": fb.id, "body": fb.body, "kind": fb.kind}


# --- Publication ---
@router.post("/collaborations/{collab_id}/publish-record")
def record_publication(
    collab_id: int,
    payload: PublishRecordRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = _get_participant_collab(db, collab_id, user)
    transition_collaboration(
        db,
        col,
        user,
        "published",
        note=payload.note or f"Published at {payload.publication_url}",
        publication_url=payload.publication_url,
    )
    db.commit()
    db.refresh(col)
    return _serialize_collab_full(db, col)


# --- Payments (Tracking Only) ---
@router.get("/collaborations/{collab_id}/payments")
def list_collab_payments(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = _get_participant_collab(db, collab_id, user)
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


@router.get("/collaborations/{collab_id}/payment-summary")
def get_payment_summary(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = _get_participant_collab(db, collab_id, user)
    return compute_payment_summary(db, col)


@router.post("/collaborations/{collab_id}/payments")
def create_payment_record(
    collab_id: int,
    payload: PaymentCreateRequest,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    col = _get_participant_collab(db, collab_id, user)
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
        f"/creator/collaborations/{col.id}",
    )
    db.commit()
    db.refresh(p)
    return {"id": p.id, "summary": compute_payment_summary(db, col)}


@router.put("/payments/{payment_id}")
def update_payment_record(
    payment_id: int,
    payload: PaymentUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = db.get(PaymentRecord, payment_id)
    if not p:
        fail(404, "Payment record not found")
    col = _get_participant_collab(db, p.collaboration_id, user)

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
        # Creator can acknowledge receipt and update invoice status (issued/acknowledged)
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
        f"/{other_role}/collaborations/{col.id}",
    )
    db.commit()
    return {"ok": True, "summary": compute_payment_summary(db, col)}


@router.get("/payments/overview")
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


# --- Metrics ---
@router.get("/collaborations/{collab_id}/metrics")
def list_metrics(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_participant_collab(db, collab_id, user)
    rows = (
        db.query(CampaignMetric)
        .filter_by(collaboration_id=collab_id)
        .order_by(CampaignMetric.recorded_on.desc(), CampaignMetric.id.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": m.id,
                "collaboration_id": m.collaboration_id,
                "deliverable_id": m.deliverable_id,
                "views": m.views,
                "reach": m.reach,
                "likes": m.likes,
                "comments": m.comments,
                "shares": m.shares,
                "saves": m.saves,
                "engagement_rate": round(((m.likes + m.comments + m.shares + m.saves) / m.views) * 100, 2) if m.views > 0 else 0.0,
                "source": m.source,
                "recorded_on": m.recorded_on.isoformat() if m.recorded_on else None,
                "note": m.note,
                "is_sample": m.is_sample,
            }
            for m in rows
        ],
        "disclaimer": "Social platform APIs are not connected. All metrics are manually reported.",
    }


@router.post("/collaborations/{collab_id}/metrics")
def record_metric(
    collab_id: int,
    payload: MetricCreateUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = _get_participant_collab(db, collab_id, user)
    source = "manual_creator_reported" if user.role == "creator" else "manual_brand_entered"
    m = CampaignMetric(
        collaboration_id=col.id,
        deliverable_id=payload.deliverable_id,
        views=payload.views,
        reach=payload.reach,
        likes=payload.likes,
        comments=payload.comments,
        shares=payload.shares,
        saves=payload.saves,
        source=source,
        recorded_by=user.id,
        recorded_on=payload.recorded_on or utcnow(),
        note=payload.note or None,
    )
    db.add(m)
    log_activity(db, user.id, "collaboration", col.id, "metrics_recorded", None, None, {"views": payload.views, "source": source})
    db.commit()
    db.refresh(m)
    eng_rate = round(((m.likes + m.comments + m.shares + m.saves) / m.views) * 100, 2) if m.views > 0 else 0.0
    return {"id": m.id, "source": m.source, "engagement_rate": eng_rate}


@router.put("/metrics/{metric_id}")
def update_metric(
    metric_id: int,
    payload: MetricCreateUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    m = db.get(CampaignMetric, metric_id)
    if not m:
        fail(404, "Metric entry not found")
    _get_participant_collab(db, m.collaboration_id, user)
    m.views = payload.views
    m.reach = payload.reach
    m.likes = payload.likes
    m.comments = payload.comments
    m.shares = payload.shares
    m.saves = payload.saves
    if payload.note is not None:
        m.note = payload.note
    db.commit()
    return {"ok": True}


# --- Messages ---
@router.get("/collaborations/{collab_id}/messages")
def list_messages(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_participant_collab(db, collab_id, user)
    rows = db.query(Message).filter_by(collaboration_id=collab_id).order_by(Message.created_at.asc(), Message.id.asc()).all()
    sender_ids = {r.sender_id for r in rows}
    users = {u.id: u for u in db.query(User).filter(User.id.in_(sender_ids)).all()} if sender_ids else {}
    return {
        "items": [
            {
                "id": m.id,
                "collaboration_id": m.collaboration_id,
                "sender_id": m.sender_id,
                "sender_name": users[m.sender_id].full_name if m.sender_id in users else "User",
                "sender_role": users[m.sender_id].role if m.sender_id in users else "",
                "body": m.body,
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in rows
        ]
    }


@router.post("/collaborations/{collab_id}/messages")
def send_message(
    collab_id: int,
    payload: MessageCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = _get_participant_collab(db, collab_id, user)
    m = Message(collaboration_id=col.id, sender_id=user.id, body=payload.body)
    db.add(m)
    other_id = col.creator_id if user.id == col.brand_id else col.brand_id
    other_role = "creator" if other_id == col.creator_id else "brand"
    create_notification(
        db,
        other_id,
        "message",
        f"New message from {user.full_name}",
        payload.body[:120],
        f"/{other_role}/collaborations/{col.id}",
    )
    db.commit()
    db.refresh(m)
    return {"id": m.id, "sender_id": m.sender_id, "sender_name": user.full_name, "sender_role": user.role, "body": m.body, "created_at": m.created_at.isoformat()}
