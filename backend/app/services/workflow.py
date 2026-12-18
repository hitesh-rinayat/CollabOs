from sqlalchemy.orm import Session
from app.core.errors import fail
from app.db.base import utcnow
from app.models.entities import ActivityLog, Campaign, CampaignMetric, Collaboration, User
from app.services.notifications import create_notification
from app.services.payments import compute_payment_summary

# Explicit transition table for Collaboration statuses (Section 12)
COLLAB_TRANSITIONS: dict[tuple[str, str], dict] = {
    ("accepted", "in_production"): {"actors": {"brand", "creator"}},
    ("in_production", "submitted"): {"actors": {"creator"}},
    ("revision_requested", "submitted"): {"actors": {"creator"}},
    ("submitted", "revision_requested"): {"actors": {"brand"}},
    ("submitted", "approved"): {"actors": {"brand"}},
    ("submitted", "rejected"): {"actors": {"brand"}},
    ("rejected", "submitted"): {"actors": {"creator"}},
    ("approved", "published"): {"actors": {"creator", "brand"}},
    ("published", "completed"): {"actors": {"brand"}},
}

APPLICATION_TRANSITIONS: dict[tuple[str, str], dict] = {
    ("applied", "shortlisted"): {"actors": {"brand"}},
    ("applied", "negotiating"): {"actors": {"brand", "creator"}},
    ("shortlisted", "negotiating"): {"actors": {"brand", "creator"}},
    ("applied", "rejected"): {"actors": {"brand"}},
    ("shortlisted", "rejected"): {"actors": {"brand"}},
    ("negotiating", "rejected"): {"actors": {"brand"}},
    ("applied", "accepted"): {"actors": {"brand"}},
    ("shortlisted", "accepted"): {"actors": {"brand"}},
    ("negotiating", "accepted"): {"actors": {"brand"}},
    ("applied", "withdrawn"): {"actors": {"creator"}},
    ("shortlisted", "withdrawn"): {"actors": {"creator"}},
    ("negotiating", "withdrawn"): {"actors": {"creator"}},
}


def log_activity(
    db: Session,
    actor_id: int,
    entity_type: str,
    entity_id: int,
    action: str,
    from_status: str | None = None,
    to_status: str | None = None,
    metadata: dict | None = None,
) -> ActivityLog:
    row = ActivityLog(
        actor_id=actor_id,
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        from_status=from_status,
        to_status=to_status,
        metadata_json=metadata or {},
        timestamp=utcnow(),
    )
    db.add(row)
    return row


def transition_collaboration(
    db: Session,
    collab: Collaboration,
    actor: User,
    target_status: str,
    note: str = "",
    publication_url: str = "",
    force_complete_note: str = "",
) -> dict:
    current = collab.status
    rule = COLLAB_TRANSITIONS.get((current, target_status))
    if not rule:
        fail(409, f"Invalid status transition from '{current}' to '{target_status}'.")
    if actor.role not in rule["actors"]:
        fail(403, f"Only {', '.join(sorted(rule['actors']))} can move a collaboration from '{current}' to '{target_status}'.")

    warnings: list[str] = []

    if target_status == "published":
        url = (publication_url or collab.publication_url or "").strip()
        if not url:
            fail(422, "Publication URL is required before marking content as published.")
        collab.publication_url = url
        collab.published_at = utcnow()

    if target_status == "completed":
        payment_summary = compute_payment_summary(db, collab)
        completion_text = (force_complete_note or note or "").strip()
        if payment_summary["status"] != "fully_paid" and not completion_text:
            fail(
                409,
                "Payment is not marked Fully Paid. Either settle tracked payments or provide an explicit completion note.",
            )
        metrics_count = db.query(CampaignMetric).filter_by(collaboration_id=collab.id).count()
        if metrics_count == 0:
            warnings.append("No campaign performance metrics have been recorded yet.")
        collab.completion_note = completion_text or "Completed with settled payments."
        collab.completed_at = utcnow()

    collab.status = target_status
    log_activity(
        db,
        actor_id=actor.id,
        entity_type="collaboration",
        entity_id=collab.id,
        action="status_transition",
        from_status=current,
        to_status=target_status,
        metadata={"note": note} if note else {},
    )

    other_user_id = collab.creator_id if actor.id == collab.brand_id else collab.brand_id
    other_role = "creator" if actor.id == collab.brand_id else "brand"
    campaign = db.get(Campaign, collab.campaign_id)
    camp_title = campaign.title if campaign else f"Collaboration #{collab.id}"
    create_notification(
        db,
        other_user_id,
        "status_change",
        f"Collaboration updated: {target_status.replace('_', ' ').title()}",
        f"{camp_title} moved from {current.replace('_', ' ')} to {target_status.replace('_', ' ')}.",
        f"/{other_role}/collaborations/{collab.id}",
    )

    return {"status": target_status, "warnings": warnings}
