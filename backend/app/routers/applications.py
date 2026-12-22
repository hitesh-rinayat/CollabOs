from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.core.deps import get_current_user, require_role
from app.core.errors import fail
from app.db.base import utcnow
from app.db.session import get_db
from app.models.entities import (
    BrandProfile,
    Campaign,
    CampaignApplication,
    Collaboration,
    CreatorProfile,
    Deliverable,
    Invitation,
    Proposal,
    SavedCampaign,
    SavedCreator,
    User,
)
from app.schemas.api_schemas import (
    AcceptApplicationRequest,
    ApplyCampaignRequest,
    InvitationCreateRequest,
    ProposalCreateRequest,
    RejectApplicationRequest,
    SavedCampaignRequest,
    ShortlistRequest,
)
from app.services.matching import compute_match, get_creator_past_avg_engagement
from app.services.notifications import create_notification
from app.services.workflow import APPLICATION_TRANSITIONS, log_activity
from app.utils.serializers import (
    serialize_application,
    serialize_campaign,
    serialize_collaboration,
    serialize_creator_profile,
)

router = APIRouter(tags=["applications"])


def _enrich_application(db: Session, app_row: CampaignApplication, include_match: bool = True) -> dict:
    data = serialize_application(app_row)
    camp = db.get(Campaign, app_row.campaign_id)
    bp = db.query(BrandProfile).filter_by(user_id=camp.brand_id).first() if camp else None
    cp = db.query(CreatorProfile).filter_by(user_id=app_row.creator_id).first()
    collab = db.query(Collaboration).filter_by(application_id=app_row.id).first()
    data["campaign"] = serialize_campaign(camp, bp) if camp else None
    data["creator"] = serialize_creator_profile(cp, include_private=False) if cp else None
    data["collaboration_id"] = collab.id if collab else None
    if include_match and camp and cp:
        data["match"] = compute_match(cp, camp, get_creator_past_avg_engagement(db, cp.user_id))
    return data


@router.post("/campaigns/{campaign_id}/apply")
def apply_to_campaign(
    campaign_id: int,
    payload: ApplyCampaignRequest,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    camp = db.get(Campaign, campaign_id)
    if not camp:
        fail(404, "Campaign not found")
    if camp.status != "published":
        fail(409, "This campaign is not accepting applications.")
    if camp.application_deadline:
        dl = camp.application_deadline
        now = utcnow()
        if dl.tzinfo is None:
            dl = dl.replace(tzinfo=now.tzinfo)
        if dl < now:
            fail(409, "The application deadline for this campaign has passed.")

    existing = db.query(CampaignApplication).filter_by(campaign_id=campaign_id, creator_id=user.id).first()
    if existing:
        fail(409, "You have already applied to this campaign.")

    app_row = CampaignApplication(
        campaign_id=campaign_id,
        creator_id=user.id,
        status="applied",
        proposed_price=payload.proposed_price,
        content_concept=payload.content_concept,
        proposed_deliverables=payload.proposed_deliverables,
        expected_timeline=payload.expected_timeline,
        portfolio_links=payload.portfolio_links,
    )
    db.add(app_row)
    db.flush()

    # Initial proposal entry so negotiation history has starting point
    db.add(
        Proposal(
            application_id=app_row.id,
            author_id=user.id,
            author_role="creator",
            amount=payload.proposed_price,
            terms=payload.proposed_deliverables,
            message=payload.content_concept,
            status="proposed",
        )
    )
    log_activity(db, user.id, "application", app_row.id, "application_submitted", None, "applied")
    creator_name = user.creator_profile.display_name if user.creator_profile else user.full_name
    create_notification(
        db,
        camp.brand_id,
        "application",
        f"New application from {creator_name}",
        f"{creator_name} applied to '{camp.title}' (proposed ₹{payload.proposed_price:,}).",
        f"/brand/campaigns/{camp.id}",
    )
    db.commit()
    db.refresh(app_row)
    return _enrich_application(db, app_row)


@router.get("/applications/mine")
def list_my_applications(
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(CampaignApplication)
        .filter_by(creator_id=user.id)
        .order_by(CampaignApplication.created_at.desc())
        .all()
    )
    return {"items": [_enrich_application(db, r) for r in rows], "total": len(rows)}


@router.get("/applications/brand")
def list_brand_applications(
    status: str = "",
    campaign_id: int | None = None,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    my_camp_ids = [c.id for c in db.query(Campaign.id).filter_by(brand_id=user.id).all()]
    if not my_camp_ids:
        return {"items": [], "total": 0}
    q = db.query(CampaignApplication).filter(CampaignApplication.campaign_id.in_(my_camp_ids))
    if campaign_id:
        q = q.filter(CampaignApplication.campaign_id == campaign_id)
    if status:
        q = q.filter(CampaignApplication.status == status)
    rows = q.order_by(CampaignApplication.created_at.desc()).all()
    items = [_enrich_application(db, r) for r in rows]
    items.sort(key=lambda x: x.get("match", {}).get("score", 0), reverse=True)
    return {"items": items, "total": len(items)}


@router.get("/campaigns/{campaign_id}/applications")
def list_campaign_applications(
    campaign_id: int,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    camp = db.get(Campaign, campaign_id)
    if not camp:
        fail(404, "Campaign not found")
    if camp.brand_id != user.id:
        fail(403, "You can only view applications for your own campaigns")
    rows = (
        db.query(CampaignApplication)
        .filter_by(campaign_id=campaign_id)
        .order_by(CampaignApplication.created_at.desc())
        .all()
    )
    items = [_enrich_application(db, r) for r in rows]
    items.sort(key=lambda x: x.get("match", {}).get("score", 0), reverse=True)
    return {"items": items, "total": len(items)}


def _get_app_and_check_brand(db: Session, app_id: int, brand_user: User) -> tuple[CampaignApplication, Campaign]:
    app_row = db.get(CampaignApplication, app_id)
    if not app_row:
        fail(404, "Application not found")
    camp = db.get(Campaign, app_row.campaign_id)
    if not camp or camp.brand_id != brand_user.id:
        fail(403, "You can only manage applications for your own campaigns")
    return app_row, camp


@router.post("/applications/{application_id}/shortlist")
def shortlist_application(
    application_id: int,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    app_row, camp = _get_app_and_check_brand(db, application_id, user)
    if (app_row.status, "shortlisted") not in APPLICATION_TRANSITIONS:
        fail(409, f"Cannot shortlist application from status '{app_row.status}'.")
    prev = app_row.status
    app_row.status = "shortlisted"
    log_activity(db, user.id, "application", app_row.id, "application_shortlisted", prev, "shortlisted")
    create_notification(
        db,
        app_row.creator_id,
        "application_shortlisted",
        "Application shortlisted",
        f"Your application for '{camp.title}' has been shortlisted.",
        "/creator/applications",
    )
    db.commit()
    return _enrich_application(db, app_row)


@router.post("/applications/{application_id}/reject")
def reject_application(
    application_id: int,
    payload: RejectApplicationRequest,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    app_row, camp = _get_app_and_check_brand(db, application_id, user)
    if (app_row.status, "rejected") not in APPLICATION_TRANSITIONS:
        fail(409, f"Cannot reject application from status '{app_row.status}'.")
    prev = app_row.status
    app_row.status = "rejected"
    app_row.rejection_reason = payload.reason
    log_activity(db, user.id, "application", app_row.id, "application_rejected", prev, "rejected")
    create_notification(
        db,
        app_row.creator_id,
        "application_rejected",
        "Application update",
        f"Your application for '{camp.title}' was not selected: {payload.reason}",
        "/creator/applications",
    )
    db.commit()
    return _enrich_application(db, app_row)


@router.post("/applications/{application_id}/withdraw")
def withdraw_application(
    application_id: int,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    app_row = db.get(CampaignApplication, application_id)
    if not app_row:
        fail(404, "Application not found")
    if app_row.creator_id != user.id:
        fail(403, "You can only withdraw your own applications")
    if (app_row.status, "withdrawn") not in APPLICATION_TRANSITIONS:
        fail(409, f"Cannot withdraw application from status '{app_row.status}'.")
    prev = app_row.status
    app_row.status = "withdrawn"
    log_activity(db, user.id, "application", app_row.id, "application_withdrawn", prev, "withdrawn")
    db.commit()
    return _enrich_application(db, app_row)


@router.post("/applications/{application_id}/accept")
def accept_application(
    application_id: int,
    payload: AcceptApplicationRequest | None = None,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    app_row, camp = _get_app_and_check_brand(db, application_id, user)
    if (app_row.status, "accepted") not in APPLICATION_TRANSITIONS:
        fail(409, f"Cannot accept application from status '{app_row.status}'.")
    existing_collab = db.query(Collaboration).filter_by(application_id=app_row.id).first()
    if existing_collab:
        fail(409, "A collaboration workspace already exists for this application.")

    accepted_proposal = (
        db.query(Proposal)
        .filter_by(application_id=app_row.id, status="accepted")
        .order_by(Proposal.created_at.desc())
        .first()
    )
    agreed_amount = (
        payload.agreed_amount
        if payload and payload.agreed_amount is not None
        else (accepted_proposal.amount if accepted_proposal else app_row.proposed_price)
    )
    deliverables_summary = (
        payload.deliverables_summary
        if payload and payload.deliverables_summary
        else (accepted_proposal.terms if accepted_proposal else app_row.proposed_deliverables)
    )
    if not deliverables_summary:
        deliverables_summary = ", ".join(
            f"{d.get('quantity', 1)}x {d.get('type', 'deliverable')}" for d in (camp.deliverables or [])
        ) or "Agreed campaign deliverables"

    prev = app_row.status
    app_row.status = "accepted"
    collab = Collaboration(
        campaign_id=camp.id,
        brand_id=camp.brand_id,
        creator_id=app_row.creator_id,
        application_id=app_row.id,
        status="accepted",
        agreed_amount=agreed_amount,
        compensation_type=camp.compensation_type,
        product_details=camp.product_details,
        advance_amount=payload.advance_amount if payload else 0,
        deliverables_summary=deliverables_summary,
        started_at=utcnow(),
    )
    db.add(collab)
    db.flush()

    # Seed deliverables from campaign brief
    for d in camp.deliverables or []:
        db.add(
            Deliverable(
                collaboration_id=collab.id,
                type=d.get("type", "ig_reel"),
                description=d.get("description") or f"{d.get('type', 'Deliverable')} for {camp.title}",
                quantity=int(d.get("quantity") or 1),
                due_date=camp.submission_deadline,
                status="pending",
            )
        )

    log_activity(db, user.id, "application", app_row.id, "application_accepted", prev, "accepted", {"collaboration_id": collab.id})
    log_activity(db, user.id, "collaboration", collab.id, "collaboration_created", None, "accepted")
    create_notification(
        db,
        app_row.creator_id,
        "application_accepted",
        "Application accepted — Workspace ready!",
        f"You have been accepted for '{camp.title}' at ₹{agreed_amount:,}.",
        f"/creator/collaborations/{collab.id}",
    )
    db.commit()
    db.refresh(collab)
    return {"application": _enrich_application(db, app_row), "collaboration": serialize_collaboration(collab)}


# --- Proposals / Negotiation ---
@router.get("/applications/{application_id}/proposals")
def list_proposals(
    application_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    app_row = db.get(CampaignApplication, application_id)
    if not app_row:
        fail(404, "Application not found")
    camp = db.get(Campaign, app_row.campaign_id)
    if user.id not in (app_row.creator_id, camp.brand_id if camp else -1):
        fail(403, "Not authorized to view proposals for this application")
    rows = db.query(Proposal).filter_by(application_id=application_id).order_by(Proposal.created_at.asc(), Proposal.id.asc()).all()
    return {
        "items": [
            {
                "id": p.id,
                "application_id": p.application_id,
                "author_id": p.author_id,
                "author_role": p.author_role,
                "amount": p.amount,
                "terms": p.terms,
                "message": p.message,
                "status": p.status,
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in rows
        ]
    }


@router.post("/applications/{application_id}/proposals")
def create_proposal(
    application_id: int,
    payload: ProposalCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    app_row = db.get(CampaignApplication, application_id)
    if not app_row:
        fail(404, "Application not found")
    camp = db.get(Campaign, app_row.campaign_id)
    if not camp or user.id not in (app_row.creator_id, camp.brand_id):
        fail(403, "Not authorized to negotiate on this application")
    if app_row.status in ("accepted", "rejected", "withdrawn"):
        fail(409, f"Negotiation is closed because application status is '{app_row.status}'.")

    prior_count = db.query(Proposal).filter_by(application_id=application_id).count()
    prop_status = "countered" if prior_count > 0 else "proposed"
    prop = Proposal(
        application_id=application_id,
        author_id=user.id,
        author_role=user.role,
        amount=payload.amount,
        terms=payload.terms,
        message=payload.message,
        status=prop_status,
    )
    db.add(prop)

    if app_row.status in ("applied", "shortlisted"):
        prev = app_row.status
        app_row.status = "negotiating"
        log_activity(db, user.id, "application", app_row.id, "negotiation_started", prev, "negotiating")

    other_id = camp.brand_id if user.id == app_row.creator_id else app_row.creator_id
    other_link = f"/brand/campaigns/{camp.id}" if other_id == camp.brand_id else "/creator/applications"
    create_notification(
        db,
        other_id,
        "negotiation",
        f"New {prop_status} offer (₹{payload.amount:,})",
        f"Update on '{camp.title}': {payload.message[:140]}",
        other_link,
    )
    db.commit()
    db.refresh(prop)
    return {
        "id": prop.id,
        "application_id": prop.application_id,
        "author_id": prop.author_id,
        "author_role": prop.author_role,
        "amount": prop.amount,
        "terms": prop.terms,
        "message": prop.message,
        "status": prop.status,
        "created_at": prop.created_at.isoformat() if prop.created_at else None,
    }


@router.post("/proposals/{proposal_id}/accept")
def accept_proposal(
    proposal_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prop = db.get(Proposal, proposal_id)
    if not prop:
        fail(404, "Proposal not found")
    app_row = db.get(CampaignApplication, prop.application_id)
    camp = db.get(Campaign, app_row.campaign_id) if app_row else None
    if not app_row or not camp or user.id not in (app_row.creator_id, camp.brand_id):
        fail(403, "Not authorized")
    if prop.author_id == user.id:
        fail(409, "You cannot accept your own proposal; the other party must accept it.")
    if prop.status != "proposed" and prop.status != "countered":
        fail(409, f"Proposal is already '{prop.status}'.")
    prop.status = "accepted"
    app_row.proposed_price = prop.amount
    app_row.proposed_deliverables = prop.terms
    other_id = camp.brand_id if user.id == app_row.creator_id else app_row.creator_id
    create_notification(
        db,
        other_id,
        "negotiation",
        f"Proposal accepted (₹{prop.amount:,})",
        f"Terms agreed for '{camp.title}'. Ready to finalize collaboration.",
        f"/brand/campaigns/{camp.id}" if other_id == camp.brand_id else "/creator/applications",
    )
    db.commit()
    return {"ok": True, "status": prop.status, "amount": prop.amount, "terms": prop.terms}


@router.post("/proposals/{proposal_id}/decline")
def decline_proposal(
    proposal_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prop = db.get(Proposal, proposal_id)
    if not prop:
        fail(404, "Proposal not found")
    app_row = db.get(CampaignApplication, prop.application_id)
    camp = db.get(Campaign, app_row.campaign_id) if app_row else None
    if not app_row or not camp or user.id not in (app_row.creator_id, camp.brand_id):
        fail(403, "Not authorized")
    if prop.author_id == user.id:
        fail(409, "You cannot decline your own proposal.")
    prop.status = "declined"
    other_id = camp.brand_id if user.id == app_row.creator_id else app_row.creator_id
    create_notification(
        db,
        other_id,
        "negotiation",
        "Proposal declined",
        f"A counter-offer on '{camp.title}' was declined.",
        f"/brand/campaigns/{camp.id}" if other_id == camp.brand_id else "/creator/applications",
    )
    db.commit()
    return {"ok": True, "status": prop.status}


# --- Invitations ---
@router.post("/invitations")
def send_invitation(
    payload: InvitationCreateRequest,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    camp = db.get(Campaign, payload.campaign_id)
    if not camp:
        fail(404, "Campaign not found")
    if camp.brand_id != user.id:
        fail(403, "You can only send invitations for your own campaigns")
    creator = db.get(User, payload.creator_id)
    if not creator or creator.role != "creator":
        fail(404, "Creator not found")
    inv = Invitation(
        campaign_id=camp.id,
        brand_id=user.id,
        creator_id=creator.id,
        message=payload.message,
        offered_amount=payload.offered_amount,
        status="pending",
    )
    db.add(inv)
    db.flush()
    bp = db.query(BrandProfile).filter_by(user_id=user.id).first()
    create_notification(
        db,
        creator.id,
        "invitation",
        f"Invitation from {bp.business_name if bp else user.full_name}",
        f"Invited to '{camp.title}' with offered amount ₹{payload.offered_amount:,}.",
        "/creator/invitations",
    )
    db.commit()
    db.refresh(inv)
    return {
        "id": inv.id,
        "campaign_id": inv.campaign_id,
        "creator_id": inv.creator_id,
        "message": inv.message,
        "offered_amount": inv.offered_amount,
        "status": inv.status,
    }


@router.get("/invitations/mine")
def list_my_invitations(
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    rows = db.query(Invitation).filter_by(creator_id=user.id).order_by(Invitation.created_at.desc()).all()
    items = []
    for inv in rows:
        camp = db.get(Campaign, inv.campaign_id)
        bp = db.query(BrandProfile).filter_by(user_id=inv.brand_id).first()
        items.append(
            {
                "id": inv.id,
                "campaign_id": inv.campaign_id,
                "campaign_title": camp.title if camp else "Campaign",
                "brand_name": bp.business_name if bp else "Brand",
                "city": camp.city if camp else "",
                "message": inv.message,
                "offered_amount": inv.offered_amount,
                "status": inv.status,
                "is_sample": inv.is_sample,
                "created_at": inv.created_at.isoformat() if inv.created_at else None,
            }
        )
    return {"items": items, "total": len(items)}


@router.post("/invitations/{invitation_id}/accept")
def accept_invitation(
    invitation_id: int,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    inv = db.get(Invitation, invitation_id)
    if not inv:
        fail(404, "Invitation not found")
    if inv.creator_id != user.id:
        fail(403, "Not your invitation")
    if inv.status != "pending":
        fail(409, f"Invitation is already '{inv.status}'.")
    camp = db.get(Campaign, inv.campaign_id)
    if not camp:
        fail(404, "Campaign not found")

    inv.status = "accepted"
    existing_app = db.query(CampaignApplication).filter_by(campaign_id=camp.id, creator_id=user.id).first()
    if not existing_app:
        existing_app = CampaignApplication(
            campaign_id=camp.id,
            creator_id=user.id,
            status="shortlisted",
            proposed_price=inv.offered_amount,
            content_concept=f"Accepted brand invitation: {inv.message}",
            proposed_deliverables=", ".join(f"{d.get('quantity', 1)}x {d.get('type', '')}" for d in (camp.deliverables or [])) or "Per campaign brief",
            expected_timeline="Per campaign timeline",
            portfolio_links=user.creator_profile.portfolio_links if user.creator_profile else [],
        )
        db.add(existing_app)
    create_notification(
        db,
        inv.brand_id,
        "invitation_accepted",
        "Invitation accepted",
        f"{user.creator_profile.display_name if user.creator_profile else user.full_name} accepted your invite for '{camp.title}'.",
        f"/brand/campaigns/{camp.id}",
    )
    db.commit()
    return {"ok": True, "status": inv.status, "campaign_id": camp.id}


@router.post("/invitations/{invitation_id}/decline")
def decline_invitation(
    invitation_id: int,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    inv = db.get(Invitation, invitation_id)
    if not inv:
        fail(404, "Invitation not found")
    if inv.creator_id != user.id:
        fail(403, "Not your invitation")
    if inv.status != "pending":
        fail(409, f"Invitation is already '{inv.status}'.")
    inv.status = "declined"
    db.commit()
    return {"ok": True, "status": inv.status}


# --- Shortlist & Saved Campaigns ---
@router.get("/shortlist")
def get_shortlist(user: User = Depends(require_role("brand")), db: Session = Depends(get_db)):
    rows = db.query(SavedCreator).filter_by(brand_id=user.id).order_by(SavedCreator.created_at.desc()).all()
    items = []
    for row in rows:
        cp = db.query(CreatorProfile).filter_by(user_id=row.creator_id).first()
        if cp:
            c_data = serialize_creator_profile(cp, include_private=False)
            c_data["note"] = row.note
            c_data["saved_id"] = row.id
            items.append(c_data)
    return {"items": items, "total": len(items)}


@router.post("/shortlist")
def add_to_shortlist(
    payload: ShortlistRequest,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    cp = db.query(CreatorProfile).filter_by(user_id=payload.creator_id).first()
    if not cp:
        fail(404, "Creator not found")
    existing = db.query(SavedCreator).filter_by(brand_id=user.id, creator_id=payload.creator_id).first()
    if existing:
        existing.note = payload.note
        db.commit()
        return {"ok": True, "creator_id": payload.creator_id}
    db.add(SavedCreator(brand_id=user.id, creator_id=payload.creator_id, note=payload.note))
    db.commit()
    return {"ok": True, "creator_id": payload.creator_id}


@router.delete("/shortlist")
def remove_from_shortlist(
    creator_id: int = Query(...),
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    row = db.query(SavedCreator).filter_by(brand_id=user.id, creator_id=creator_id).first()
    if row:
        db.delete(row)
        db.commit()
    return {"ok": True}


@router.get("/saved-campaigns")
def get_saved_campaigns(user: User = Depends(require_role("creator")), db: Session = Depends(get_db)):
    rows = db.query(SavedCampaign).filter_by(creator_id=user.id).order_by(SavedCampaign.created_at.desc()).all()
    items = []
    for row in rows:
        camp = db.get(Campaign, row.campaign_id)
        if camp and camp.status in ("published", "closed"):
            bp = db.query(BrandProfile).filter_by(user_id=camp.brand_id).first()
            items.append(serialize_campaign(camp, bp))
    return {"items": items, "total": len(items)}


@router.post("/saved-campaigns")
def save_campaign(
    payload: SavedCampaignRequest,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    camp = db.get(Campaign, payload.campaign_id)
    if not camp:
        fail(404, "Campaign not found")
    if camp.status not in ("published", "closed"):
        fail(404, "Campaign not found")
    existing = db.query(SavedCampaign).filter_by(creator_id=user.id, campaign_id=payload.campaign_id).first()
    if not existing:
        db.add(SavedCampaign(creator_id=user.id, campaign_id=payload.campaign_id))
        db.commit()
    return {"ok": True, "campaign_id": payload.campaign_id}


@router.delete("/saved-campaigns")
def unsave_campaign(
    campaign_id: int = Query(...),
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    row = db.query(SavedCampaign).filter_by(creator_id=user.id, campaign_id=campaign_id).first()
    if row:
        db.delete(row)
        db.commit()
    return {"ok": True}
