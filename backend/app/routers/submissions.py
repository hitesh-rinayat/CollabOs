import base64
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
    Campaign,
    Collaboration,
    ContentSubmission,
    Deliverable,
    Feedback,
    User,
)
from app.routers.collaborations import get_participant_collab
from app.schemas import (
    STANDARD_ERROR_RESPONSES,
    SubmissionCommentRequest,
    SubmissionCommentResponse,
    SubmissionCreateRequest,
    SubmissionCreatedResponse,
    SubmissionListResponse,
    SubmissionReviewRequest,
    SubmissionReviewResponse,
)
from app.services.workflow import log_activity, transition_collaboration

router = APIRouter(tags=["submissions"])

ALLOWED_UPLOAD_EXTS = {".mp4", ".mov", ".webm", ".jpg", ".jpeg", ".png", ".pdf"}


def _serialize_submissions(db: Session, subs: list[ContentSubmission]) -> list[dict]:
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
    return items


@router.get(
    "/submissions/mine",
    summary="List all content submissions made by the current creator across collaborations",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
def list_my_submissions(
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    collabs = db.query(Collaboration).filter_by(creator_id=user.id).all()
    collab_map = {c.id: c for c in collabs}
    if not collab_map:
        return {"items": [], "total": 0}
    subs = (
        db.query(ContentSubmission)
        .filter(ContentSubmission.collaboration_id.in_(list(collab_map.keys())))
        .order_by(ContentSubmission.submitted_at.desc(), ContentSubmission.id.desc())
        .all()
    )
    camps = {
        c.id: c
        for c in db.query(Campaign).filter(Campaign.id.in_([col.campaign_id for col in collabs])).all()
    }
    serialized = _serialize_submissions(db, subs)
    for item in serialized:
        col = collab_map.get(item["collaboration_id"])
        camp = camps.get(col.campaign_id) if col else None
        item["campaign_title"] = camp.title if camp else f"Collaboration #{item['collaboration_id']}"
        item["collaboration_status"] = col.status if col else ""
    return {"items": serialized, "total": len(serialized)}


@router.get(
    "/collaborations/{collab_id}/submissions",
    response_model=SubmissionListResponse,
    summary="List versioned content submissions and feedback for a collaboration",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def list_submissions(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_participant_collab(db, collab_id, user)
    subs = (
        db.query(ContentSubmission)
        .filter_by(collaboration_id=collab_id)
        .order_by(ContentSubmission.version.desc())
        .all()
    )
    return {"items": _serialize_submissions(db, subs)}


@router.post(
    "/collaborations/{collab_id}/submissions",
    response_model=SubmissionCreatedResponse,
    summary="Submit a new content draft version (Creator only)",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
        422: STANDARD_ERROR_RESPONSES[422],
    },
)
def submit_content(
    collab_id: int,
    payload: SubmissionCreateRequest,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    col = get_participant_collab(db, collab_id, user)
    if col.status not in ("accepted", "in_production", "revision_requested", "rejected"):
        fail(409, f"Cannot submit content while collaboration is in '{col.status}' status.")

    if col.status == "accepted":
        transition_collaboration(db, col, user, "in_production", note="Started production upon submission")

    stored_path = None
    stored_name = None
    if payload.file_base64:
        settings = get_settings()
        ext = Path(payload.file_name or "upload.bin").suffix.lower()
        if ext not in ALLOWED_UPLOAD_EXTS:
            fail(422, f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_UPLOAD_EXTS))}")
        try:
            raw = base64.b64decode(payload.file_base64, validate=True)
        except Exception:
            fail(422, "Invalid encoded file payload.")
        max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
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


@router.get(
    "/submissions/{submission_id}/file",
    summary="Download an uploaded submission draft file (participants only)",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def download_submission_file(
    submission_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = db.get(ContentSubmission, submission_id)
    if not sub or not sub.file_path:
        fail(404, "Uploaded file not found")
    get_participant_collab(db, sub.collaboration_id, user)
    p = Path(sub.file_path)
    if not p.exists():
        fail(404, "File no longer exists on server")
    return FileResponse(path=p, filename=sub.file_name or p.name)


@router.post(
    "/submissions/{submission_id}/approve",
    response_model=SubmissionReviewResponse,
    summary="Explicitly approve a creator content submission (Brand only)",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
    },
)
def approve_submission(
    submission_id: int,
    payload: SubmissionReviewRequest | None = None,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    sub = db.get(ContentSubmission, submission_id)
    if not sub:
        fail(404, "Submission not found")
    col = get_participant_collab(db, sub.collaboration_id, user)
    if sub.status != "submitted":
        fail(409, f"Submission cannot be approved from status '{sub.status}'.")

    sub.status = "approved"
    sub.reviewed_at = utcnow()
    if sub.deliverable_id:
        d = db.get(Deliverable, sub.deliverable_id)
        if d:
            d.status = "approved"
    fb_text = payload.feedback if payload and payload.feedback else "Submission approved for publication."
    db.add(Feedback(submission_id=sub.id, author_id=user.id, kind="approval", body=fb_text))
    transition_collaboration(db, col, user, "approved", note=fb_text)
    db.commit()
    return {"ok": True, "submission_status": sub.status, "collaboration_status": col.status}


@router.post(
    "/submissions/{submission_id}/request-revision",
    response_model=SubmissionReviewResponse,
    summary="Request revisions on a content submission with feedback (Brand only)",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
        422: STANDARD_ERROR_RESPONSES[422],
    },
)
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
    col = get_participant_collab(db, sub.collaboration_id, user)
    if sub.status != "submitted":
        fail(409, f"Cannot request revision from submission status '{sub.status}'.")

    sub.status = "revision_requested"
    sub.reviewed_at = utcnow()
    db.add(Feedback(submission_id=sub.id, author_id=user.id, kind="revision_request", body=payload.feedback))
    transition_collaboration(db, col, user, "revision_requested", note=payload.feedback)
    db.commit()
    return {"ok": True, "submission_status": sub.status, "collaboration_status": col.status}


@router.post(
    "/submissions/{submission_id}/reject",
    response_model=SubmissionReviewResponse,
    summary="Reject a content submission with a required reason (Brand only)",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
        422: STANDARD_ERROR_RESPONSES[422],
    },
)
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
    col = get_participant_collab(db, sub.collaboration_id, user)
    if sub.status != "submitted":
        fail(409, f"Cannot reject submission from status '{sub.status}'.")

    sub.status = "rejected"
    sub.reviewed_at = utcnow()
    db.add(Feedback(submission_id=sub.id, author_id=user.id, kind="rejection", body=reason, rejection_reason=reason))
    transition_collaboration(db, col, user, "rejected", note=reason)
    db.commit()
    return {"ok": True, "submission_status": sub.status, "collaboration_status": col.status}


@router.post(
    "/submissions/{submission_id}/comments",
    response_model=SubmissionCommentResponse,
    summary="Add a comment to a content submission",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def comment_on_submission(
    submission_id: int,
    payload: SubmissionCommentRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = db.get(ContentSubmission, submission_id)
    if not sub:
        fail(404, "Submission not found")
    get_participant_collab(db, sub.collaboration_id, user)
    fb = Feedback(submission_id=sub.id, author_id=user.id, kind="comment", body=payload.body)
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return {"id": fb.id, "body": fb.body, "kind": fb.kind}
