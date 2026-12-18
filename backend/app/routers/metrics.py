from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.deps import get_current_user
from app.core.errors import fail
from app.db.base import utcnow
from app.db.session import get_db
from app.models.entities import CampaignMetric, User
from app.routers.collaborations import get_participant_collab
from app.schemas import (
    MetricCreateUpdateRequest,
    MetricCreatedResponse,
    MetricListResponse,
    OkResponse,
    STANDARD_ERROR_RESPONSES,
)
from app.services.workflow import log_activity

router = APIRouter(tags=["metrics"])


@router.get(
    "/collaborations/{collab_id}/metrics",
    response_model=MetricListResponse,
    summary="List manually recorded performance metrics for a collaboration",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def list_metrics(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_participant_collab(db, collab_id, user)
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


@router.post(
    "/collaborations/{collab_id}/metrics",
    response_model=MetricCreatedResponse,
    summary="Record a manual performance snapshot",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def record_metric(
    collab_id: int,
    payload: MetricCreateUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = get_participant_collab(db, collab_id, user)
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


@router.put(
    "/metrics/{metric_id}",
    response_model=OkResponse,
    summary="Update a recorded performance snapshot",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def update_metric(
    metric_id: int,
    payload: MetricCreateUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    m = db.get(CampaignMetric, metric_id)
    if not m:
        fail(404, "Metric entry not found")
    get_participant_collab(db, m.collaboration_id, user)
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
