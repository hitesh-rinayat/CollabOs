from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.deps import get_current_user
from app.core.errors import fail
from app.db.session import get_db
from app.models.entities import Campaign, CampaignApplication, Proposal, User
from app.schemas import (
    ProposalActionResponse,
    ProposalCreateRequest,
    ProposalListResponse,
    ProposalOut,
    STANDARD_ERROR_RESPONSES,
)
from app.services.notifications import create_notification
from app.services.workflow import log_activity

router = APIRouter(tags=["proposals"])


@router.get(
    "/applications/{application_id}/proposals",
    response_model=ProposalListResponse,
    summary="Get append-only negotiation proposal history for an application",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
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


@router.post(
    "/applications/{application_id}/proposals",
    response_model=ProposalOut,
    summary="Submit a proposal or counter-proposal on an application",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
        422: STANDARD_ERROR_RESPONSES[422],
    },
)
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


@router.post(
    "/proposals/{proposal_id}/accept",
    response_model=ProposalActionResponse,
    summary="Accept a counterparty's proposal",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
    },
)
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


@router.post(
    "/proposals/{proposal_id}/decline",
    response_model=ProposalActionResponse,
    summary="Decline a counterparty's proposal",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
    },
)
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
