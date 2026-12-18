from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.core.deps import require_role
from app.core.errors import fail
from app.db.session import get_db
from app.models.entities import BrandProfile, Campaign, CreatorProfile, SavedCampaign, SavedCreator, User
from app.schemas import (
    CampaignListResponse,
    CreatorListResponse,
    OkResponse,
    STANDARD_ERROR_RESPONSES,
    SavedCampaignMutationResponse,
    SavedCampaignRequest,
    ShortlistMutationResponse,
    ShortlistRequest,
)
from app.utils.serializers import serialize_campaign, serialize_creator_profile

router = APIRouter(tags=["saved"])


@router.get(
    "/shortlist",
    response_model=CreatorListResponse,
    summary="Get brand's shortlisted creators",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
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
    return {"items": items, "total": len(items), "page": 1, "page_size": max(len(items), 1)}


@router.post(
    "/shortlist",
    response_model=ShortlistMutationResponse,
    summary="Save or update a creator in brand shortlist",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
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


@router.delete(
    "/shortlist",
    response_model=OkResponse,
    summary="Remove a creator from brand shortlist",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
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


@router.get(
    "/saved-campaigns",
    response_model=CampaignListResponse,
    summary="Get creator's saved campaigns",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
def get_saved_campaigns(user: User = Depends(require_role("creator")), db: Session = Depends(get_db)):
    rows = db.query(SavedCampaign).filter_by(creator_id=user.id).order_by(SavedCampaign.created_at.desc()).all()
    items = []
    for row in rows:
        camp = db.get(Campaign, row.campaign_id)
        if camp:
            bp = db.query(BrandProfile).filter_by(user_id=camp.brand_id).first()
            items.append(serialize_campaign(camp, bp))
    return {"items": items, "total": len(items)}


@router.post(
    "/saved-campaigns",
    response_model=SavedCampaignMutationResponse,
    summary="Bookmark a campaign (Creator only)",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def save_campaign(
    payload: SavedCampaignRequest,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    camp = db.get(Campaign, payload.campaign_id)
    if not camp:
        fail(404, "Campaign not found")
    existing = db.query(SavedCampaign).filter_by(creator_id=user.id, campaign_id=payload.campaign_id).first()
    if not existing:
        db.add(SavedCampaign(creator_id=user.id, campaign_id=payload.campaign_id))
        db.commit()
    return {"ok": True, "campaign_id": payload.campaign_id}


@router.delete(
    "/saved-campaigns",
    response_model=OkResponse,
    summary="Remove a campaign bookmark",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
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
