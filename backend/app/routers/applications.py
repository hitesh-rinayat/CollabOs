from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.deps import require_role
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
    Proposal,
    User,
)
from app.schemas import (
    AcceptApplicationRequest,
    AcceptApplicationResponse,
    ApplicationListResponse,
    ApplicationOut,
    ApplyCampaignRequest,
    RejectApplicationRequest,
    STANDARD_ERROR_RESPONSES,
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


def _get_app_and_check_brand(db: Session, app_id: int, brand_user: User) -> tuple[CampaignApplication, Campaign]:
    app_row = db.get(CampaignApplication, app_id)
    if not app_row:
        fail(404, "Application not found")
    camp = db.get(Campaign, app_row.campaign_id)
    if not camp or camp.brand_id != brand_user.id:
        fail(403, "You can only manage applications for your own campaigns")
    return app_row, camp


@router.post(
    "/campaigns/{campaign_id}/apply",
    response_model=ApplicationOut,
    summary="Apply to a published campaign (Creator only)",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
        422: STANDARD_ERROR_RESPONSES[422],
    },
)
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


@router.get(
    "/applications/mine",
    response_model=ApplicationListResponse,
    summary="List applications submitted by the current creator",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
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


@router.get(
    "/applications/brand",
    response_model=ApplicationListResponse,
    summary="List applications across all campaigns owned by the current brand",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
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


@router.get(
    "/campaigns/{campaign_id}/applications",
    response_model=ApplicationListResponse,
    summary="List applicants for a specific brand campaign (ranked by match score)",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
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


@router.post(
    "/applications/{application_id}/shortlist",
    response_model=ApplicationOut,
    summary="Shortlist a creator application",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
    },
)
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


@router.post(
    "/applications/{application_id}/reject",
    response_model=ApplicationOut,
    summary="Reject an application with a required reason",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
        422: STANDARD_ERROR_RESPONSES[422],
    },
)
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


@router.post(
    "/applications/{application_id}/withdraw",
    response_model=ApplicationOut,
    summary="Withdraw an application before acceptance (Creator only)",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
    },
)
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


@router.post(
    "/applications/{application_id}/accept",
    response_model=AcceptApplicationResponse,
    summary="Accept an application and create the shared collaboration workspace",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
    },
)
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
