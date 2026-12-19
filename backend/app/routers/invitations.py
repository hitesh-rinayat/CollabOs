from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.deps import require_role
from app.core.errors import fail
from app.db.session import get_db
from app.models.entities import BrandProfile, Campaign, CampaignApplication, Invitation, User
from app.schemas import (
    InvitationAcceptResponse,
    InvitationCreateRequest,
    InvitationListResponse,
    InvitationOut,
    STANDARD_ERROR_RESPONSES,
    StatusOkResponse,
)
from app.services.notifications import create_notification

router = APIRouter(prefix="/invitations", tags=["invitations"])


@router.post(
    "",
    response_model=InvitationOut,
    summary="Send a direct campaign invitation to a creator (Brand only)",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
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


@router.get(
    "/mine",
    response_model=InvitationListResponse,
    summary="List invitations received by the current creator",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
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


@router.post(
    "/{invitation_id}/accept",
    response_model=InvitationAcceptResponse,
    summary="Accept a brand invitation and create a shortlisted application",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
    },
)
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


@router.post(
    "/{invitation_id}/decline",
    response_model=StatusOkResponse,
    summary="Decline a brand invitation",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
    },
)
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
