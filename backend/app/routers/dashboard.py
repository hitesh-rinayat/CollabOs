from datetime import timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.deps import require_role
from app.db.base import utcnow
from app.db.session import get_db
from app.models.entities import (
    ActivityLog,
    BrandProfile,
    Campaign,
    CampaignApplication,
    Collaboration,
    Deliverable,
    Invitation,
    PaymentRecord,
    User,
)
from app.schemas import BrandDashboardResponse, CreatorDashboardResponse, STANDARD_ERROR_RESPONSES
from app.services.analytics import get_brand_analytics
from app.services.matching import compute_match, get_creator_past_avg_engagement
from app.services.notifications import sync_due_reminders
from app.services.payments import compute_payment_summary
from app.utils.serializers import serialize_campaign

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get(
    "/brand",
    response_model=BrandDashboardResponse,
    summary="Get brand dashboard KPIs, campaign performance, and recent activity",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
def brand_dashboard(user: User = Depends(require_role("brand")), db: Session = Depends(get_db)):
    sync_due_reminders(db, user)
    campaigns = db.query(Campaign).filter_by(brand_id=user.id).all()
    camp_ids = [c.id for c in campaigns]
    apps = db.query(CampaignApplication).filter(CampaignApplication.campaign_id.in_(camp_ids)).all() if camp_ids else []
    collabs = db.query(Collaboration).filter_by(brand_id=user.id).all()
    collab_ids = [c.id for c in collabs]

    total_spend = 0
    if collab_ids:
        paid = db.query(PaymentRecord).filter(PaymentRecord.collaboration_id.in_(collab_ids), PaymentRecord.paid_on.isnot(None)).all()
        total_spend = sum(p.amount for p in paid)

    analytics = get_brand_analytics(db, user.id)
    activity_rows = (
        db.query(ActivityLog)
        .filter(
            ((ActivityLog.entity_type == "campaign") & (ActivityLog.entity_id.in_(camp_ids)))
            | ((ActivityLog.entity_type == "collaboration") & (ActivityLog.entity_id.in_(collab_ids)))
            | (ActivityLog.actor_id == user.id)
        )
        .order_by(ActivityLog.timestamp.desc())
        .limit(10)
        .all()
        if (camp_ids or collab_ids)
        else []
    )

    return {
        "kpis": {
            "active_campaigns": sum(1 for c in campaigns if c.status == "published"),
            "total_applications": len(apps),
            "shortlisted_creators": sum(1 for a in apps if a.status == "shortlisted"),
            "active_collaborations": sum(1 for c in collabs if c.status != "completed"),
            "pending_approvals": sum(1 for c in collabs if c.status == "submitted"),
            "completed_collaborations": sum(1 for c in collabs if c.status == "completed"),
            "total_campaign_spend": total_spend,
        },
        "performance": analytics["summary"],
        "campaign_performance": analytics["campaign_comparison"],
        "recent_activity": [
            {
                "id": a.id,
                "action": a.action,
                "entity_type": a.entity_type,
                "entity_id": a.entity_id,
                "from_status": a.from_status,
                "to_status": a.to_status,
                "timestamp": a.timestamp.isoformat() if a.timestamp else None,
            }
            for a in activity_rows
        ],
    }


@router.get(
    "/creator",
    response_model=CreatorDashboardResponse,
    summary="Get creator dashboard KPIs, matched campaign recommendations, and recent activity",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
def creator_dashboard(user: User = Depends(require_role("creator")), db: Session = Depends(get_db)):
    sync_due_reminders(db, user)
    collabs = db.query(Collaboration).filter_by(creator_id=user.id).all()
    collab_ids = [c.id for c in collabs]
    apps = db.query(CampaignApplication).filter_by(creator_id=user.id).all()
    invitations = db.query(Invitation).filter_by(creator_id=user.id, status="pending").count()

    now = utcnow()
    soon = now + timedelta(days=7)
    upcoming_deadlines = 0
    if collab_ids:
        deliverables = db.query(Deliverable).filter(Deliverable.collaboration_id.in_(collab_ids), Deliverable.status != "approved").all()
        for d in deliverables:
            if d.due_date:
                due = d.due_date if d.due_date.tzinfo else d.due_date.replace(tzinfo=now.tzinfo)
                if now <= due <= soon:
                    upcoming_deadlines += 1

    total_earnings = 0
    pending_payments = 0
    for col in collabs:
        summary = compute_payment_summary(db, col)
        total_earnings += summary["paid_amount"]
        pending_payments += summary["outstanding_balance"]

    published = db.query(Campaign).filter_by(status="published").all()
    brand_profiles = {bp.user_id: bp for bp in db.query(BrandProfile).all()}
    cp = user.creator_profile
    past_eng = get_creator_past_avg_engagement(db, user.id) if cp else None
    recommended = []
    if cp:
        for c in published:
            m = compute_match(cp, c, past_eng)
            item = serialize_campaign(c, brand_profiles.get(c.brand_id))
            item["match"] = m
            recommended.append(item)
        recommended.sort(key=lambda x: x["match"]["score"], reverse=True)

    activity_rows = (
        db.query(ActivityLog)
        .filter(
            ((ActivityLog.entity_type == "collaboration") & (ActivityLog.entity_id.in_(collab_ids)))
            | (ActivityLog.actor_id == user.id)
        )
        .order_by(ActivityLog.timestamp.desc())
        .limit(10)
        .all()
    )

    return {
        "kpis": {
            "active_collaborations": sum(1 for c in collabs if c.status != "completed"),
            "pending_applications": sum(1 for a in apps if a.status in ("applied", "shortlisted", "negotiating")),
            "new_invitations": invitations,
            "upcoming_deadlines": upcoming_deadlines,
            "total_earnings": total_earnings,
            "pending_payments": pending_payments,
        },
        "recommended_campaigns": recommended[:4],
        "recent_activity": [
            {
                "id": a.id,
                "action": a.action,
                "entity_type": a.entity_type,
                "entity_id": a.entity_id,
                "from_status": a.from_status,
                "to_status": a.to_status,
                "timestamp": a.timestamp.isoformat() if a.timestamp else None,
            }
            for a in activity_rows
        ],
    }
