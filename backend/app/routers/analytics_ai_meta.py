from datetime import timedelta
from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.constants import (
    CITIES,
    COMPENSATION_TYPES,
    DELIVERABLE_TYPES,
    DEMO_ACCOUNT_PASSWORD,
    INDUSTRIES,
    LANGUAGES,
    NICHES,
)
from app.core.deps import get_current_user, require_role
from app.core.errors import fail
from app.core.security import rate_limit
from app.db.base import utcnow
from app.db.session import get_db
from app.models.entities import (
    ActivityLog,
    BrandProfile,
    Campaign,
    CampaignApplication,
    Collaboration,
    CreatorNote,
    Deliverable,
    Invitation,
    Notification,
    PaymentRecord,
    User,
)
from app.schemas.api_schemas import (
    AIAssistantRequest,
    AICampaignBriefRequest,
    AICreatorStudioRequest,
    AIMatchCreatorsRequest,
    AIVideoAnalyzeRequest,
    CreatorNoteCreateRequest,
)
from app.services.ai import (
    analyze_video_or_script,
    generate_campaign_brief,
    generate_creator_studio_content,
    generate_insights,
    get_ai_status,
    match_creators_from_query,
    run_business_assistant,
)
from app.services.analytics import get_brand_analytics, get_creator_analytics
from app.services.matching import compute_match, get_creator_past_avg_engagement
from app.services.notifications import sync_due_reminders
from app.services.payments import compute_payment_summary
from app.utils.serializers import serialize_campaign

router = APIRouter(tags=["analytics_ai_meta"])


@router.get("/health")
def health():
    settings = get_settings()
    demo_accounts = settings.ENABLE_DEMO_ACCOUNTS and settings.APP_ENV == "development"
    return {
        "status": "ok",
        "demo_accounts": demo_accounts,
        "demo_credentials": (
            {
                "brand_email": "brand@demo.collabos.ai",
                "creator_email": "creator@demo.collabos.ai",
                "password": DEMO_ACCOUNT_PASSWORD,
            }
            if demo_accounts
            else None
        ),
        "ai": get_ai_status(),
    }


@router.get("/meta/categories")
def get_meta_categories():
    return {
        "niches": NICHES,
        "industries": INDUSTRIES,
        "languages": LANGUAGES,
        "cities": CITIES,
        "deliverable_types": DELIVERABLE_TYPES,
        "compensation_types": COMPENSATION_TYPES,
    }


# --- Dashboards ---
@router.get("/dashboard/brand")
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


@router.get("/dashboard/creator")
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

    # Recommended campaigns using deterministic matching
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


# --- Analytics ---
@router.get("/analytics/brand")
def analytics_brand(
    start_date: str = "",
    end_date: str = "",
    campaign_id: int | None = None,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    return get_brand_analytics(db, user.id, start_date or None, end_date or None, campaign_id)


@router.get("/analytics/creator")
def analytics_creator(
    start_date: str = "",
    end_date: str = "",
    campaign_id: int | None = None,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    return get_creator_analytics(db, user.id, start_date or None, end_date or None, campaign_id)


# --- Notifications ---
@router.get("/notifications")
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


@router.get("/notifications/unread-count")
def unread_notification_count(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    count = db.query(Notification).filter_by(user_id=user.id, is_read=False).count()
    return {"unread_count": count}


@router.post("/notifications/{notification_id}/read")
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


@router.post("/notifications/read-all")
def mark_all_notifications_read(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    now = utcnow()
    db.query(Notification).filter_by(user_id=user.id, is_read=False).update({"is_read": True, "read_at": now})
    db.commit()
    return {"ok": True}


# --- AI Endpoints ---
@router.get("/ai/status")
def ai_status():
    return get_ai_status()


@router.post("/ai/campaign-brief")
def ai_campaign_brief(
    payload: AICampaignBriefRequest,
    request: Request,
    user: User = Depends(require_role("brand")),
):
    rate_limit(request, "ai_brief", 30)
    return generate_campaign_brief(payload.model_dump())


@router.post("/ai/match-creators")
def ai_match_creators(
    payload: AIMatchCreatorsRequest,
    request: Request,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    rate_limit(request, "ai_match", 30)
    if payload.campaign_id is not None:
        campaign = db.get(Campaign, payload.campaign_id)
        if not campaign or campaign.brand_id != user.id:
            fail(404, "Campaign not found")
    return match_creators_from_query(db, payload.query, payload.campaign_id)


@router.post("/ai/creator-studio")
def ai_creator_studio(
    payload: AICreatorStudioRequest,
    request: Request,
    user: User = Depends(require_role("creator")),
):
    rate_limit(request, "ai_studio", 40)
    return generate_creator_studio_content(payload.model_dump())


@router.get("/ai/creator-notes")
def list_creator_notes(user: User = Depends(require_role("creator")), db: Session = Depends(get_db)):
    rows = db.query(CreatorNote).filter_by(creator_id=user.id).order_by(CreatorNote.created_at.desc()).all()
    return {
        "items": [
            {"id": r.id, "tool": r.tool, "title": r.title, "content": r.content, "created_at": r.created_at.isoformat()}
            for r in rows
        ]
    }


@router.post("/ai/creator-notes")
def save_creator_note(
    payload: CreatorNoteCreateRequest,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    note = CreatorNote(creator_id=user.id, tool=payload.tool, title=payload.title, content=payload.content)
    db.add(note)
    db.commit()
    db.refresh(note)
    return {"id": note.id, "title": note.title, "tool": note.tool, "content": note.content}


@router.delete("/ai/creator-notes/{note_id}")
def delete_creator_note(
    note_id: int,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    note = db.get(CreatorNote, note_id)
    if not note or note.creator_id != user.id:
        fail(404, "Note not found")
    db.delete(note)
    db.commit()
    return {"ok": True}


@router.post("/ai/insights")
def ai_insights(
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limit(request, "ai_insights", 30)
    return generate_insights(db, user)


@router.post("/ai/assistant")
def ai_assistant(
    payload: AIAssistantRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limit(request, "ai_assistant", 40)
    return run_business_assistant(db, user, payload.message)


@router.post("/ai/video-analyze")
def ai_video_analyze(
    payload: AIVideoAnalyzeRequest,
    request: Request,
    user: User = Depends(require_role("creator")),
):
    rate_limit(request, "ai_video", 20)
    return analyze_video_or_script(payload.model_dump())
