from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.core.deps import get_optional_user, require_role
from app.core.errors import fail
from app.db.session import get_db
from app.models.entities import BrandProfile, Campaign, CreatorProfile, User
from app.schemas import (
    BrandProfileOut,
    BrandProfileUpdate,
    CreatorListResponse,
    CreatorProfileOut,
    CreatorProfileUpdate,
    STANDARD_ERROR_RESPONSES,
    UserResponse,
)
from app.services.matching import compute_match, get_creator_past_avg_engagement
from app.utils.serializers import serialize_brand_profile, serialize_creator_profile, serialize_user

router = APIRouter(tags=["profiles"])


@router.get(
    "/brands/me",
    response_model=UserResponse,
    summary="Get authenticated brand profile",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
def get_my_brand(user: User = Depends(require_role("brand"))):
    return serialize_user(user)


@router.put(
    "/brands/me",
    response_model=UserResponse,
    summary="Update authenticated brand profile",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 422: STANDARD_ERROR_RESPONSES[422]},
)
def update_my_brand(
    payload: BrandProfileUpdate,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    if payload.full_name:
        user.full_name = payload.full_name
    if payload.city:
        user.city = payload.city
    if payload.state:
        user.state = payload.state
    bp = user.brand_profile
    if not bp:
        bp = BrandProfile(user_id=user.id, business_name=payload.business_name)
        db.add(bp)
    bp.business_name = payload.business_name
    bp.category = payload.category
    bp.description = payload.description
    bp.location = payload.location or f"{user.city}, {user.state}"
    bp.website = payload.website
    bp.social_url = payload.social_url
    bp.contact_person = payload.contact_person
    bp.contact_phone = payload.contact_phone
    db.commit()
    db.refresh(user)
    return serialize_user(user)


@router.get(
    "/brands/{brand_id}",
    response_model=BrandProfileOut,
    summary="Get public brand profile details",
    responses={404: STANDARD_ERROR_RESPONSES[404]},
)
def get_brand_detail(brand_id: int, db: Session = Depends(get_db)):
    bp = db.query(BrandProfile).filter((BrandProfile.user_id == brand_id) | (BrandProfile.id == brand_id)).first()
    if not bp:
        fail(404, "Brand profile not found")
    return serialize_brand_profile(bp, include_contact=False)


@router.get(
    "/creators/me",
    response_model=UserResponse,
    summary="Get authenticated creator profile",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
def get_my_creator(user: User = Depends(require_role("creator"))):
    return serialize_user(user)


@router.put(
    "/creators/me",
    response_model=UserResponse,
    summary="Update authenticated creator profile & portfolio",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 422: STANDARD_ERROR_RESPONSES[422]},
)
def update_my_creator(
    payload: CreatorProfileUpdate,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    if payload.full_name:
        user.full_name = payload.full_name
    user.city = payload.city
    user.state = payload.state
    cp = user.creator_profile
    if not cp:
        cp = CreatorProfile(user_id=user.id, display_name=payload.display_name)
        db.add(cp)
    cp.display_name = payload.display_name
    cp.niche = payload.niche
    cp.secondary_niches = payload.secondary_niches
    cp.city = payload.city
    cp.state = payload.state
    cp.instagram_url = payload.instagram_url
    cp.youtube_url = payload.youtube_url
    cp.followers = payload.followers
    cp.avg_views = payload.avg_views
    cp.engagement_rate = payload.engagement_rate
    cp.stats_source = "self_reported"
    cp.languages = payload.languages
    cp.collab_preferences = payload.collab_preferences
    cp.audience_info = payload.audience_info
    cp.portfolio_links = payload.portfolio_links
    cp.starting_budget = payload.starting_budget
    cp.bio = payload.bio
    db.commit()
    db.refresh(user)
    return serialize_user(user)


@router.get(
    "/creators",
    response_model=CreatorListResponse,
    summary="Search, filter, sort, and paginate creator directory",
    description="Supports search query, city, state, niche, platform, follower/view/engagement/budget filters, sorting, and optional deterministic match scoring against a campaign.",
)
def list_creators(
    q: str = "",
    city: str = "",
    state: str = "",
    niche: str = "",
    platform: str = "",
    min_followers: int | None = None,
    max_followers: int | None = None,
    min_views: int | None = None,
    max_views: int | None = None,
    min_engagement: float | None = None,
    max_budget: int | None = None,
    language: str = "",
    sort: str = "followers",
    campaign_id: int | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    query = db.query(CreatorProfile)
    if q.strip():
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                CreatorProfile.display_name.ilike(like),
                CreatorProfile.niche.ilike(like),
                CreatorProfile.city.ilike(like),
                CreatorProfile.bio.ilike(like),
            )
        )
    if city.strip():
        query = query.filter(CreatorProfile.city.ilike(f"%{city.strip()}%"))
    if state.strip():
        query = query.filter(CreatorProfile.state.ilike(f"%{state.strip()}%"))
    if niche.strip():
        query = query.filter(CreatorProfile.niche.ilike(f"%{niche.strip()}%"))
    if platform == "instagram":
        query = query.filter(CreatorProfile.instagram_url != "")
    elif platform == "youtube":
        query = query.filter(CreatorProfile.youtube_url != "")
    elif platform == "both":
        query = query.filter(CreatorProfile.instagram_url != "", CreatorProfile.youtube_url != "")
    if min_followers is not None:
        query = query.filter(CreatorProfile.followers >= min_followers)
    if max_followers is not None:
        query = query.filter(CreatorProfile.followers <= max_followers)
    if min_views is not None:
        query = query.filter(CreatorProfile.avg_views >= min_views)
    if max_views is not None:
        query = query.filter(CreatorProfile.avg_views <= max_views)
    if min_engagement is not None:
        query = query.filter(CreatorProfile.engagement_rate >= min_engagement)
    if max_budget is not None:
        query = query.filter(
            or_(CreatorProfile.starting_budget.is_(None), CreatorProfile.starting_budget <= max_budget)
        )

    all_rows = query.all()
    if language.strip():
        lang_l = language.strip().lower()
        all_rows = [r for r in all_rows if any(lang_l in l.lower() for l in (r.languages or []))]

    campaign = None
    if campaign_id is not None:
        campaign = db.get(Campaign, campaign_id)
        if campaign and user and user.role == "brand" and campaign.brand_id != user.id:
            campaign = None

    items = []
    for cp in all_rows:
        item = serialize_creator_profile(cp, include_private=False)
        if campaign:
            past_eng = get_creator_past_avg_engagement(db, cp.user_id)
            item["match"] = compute_match(cp, campaign, past_eng)
        items.append(item)

    if sort == "best_match" and campaign:
        items.sort(key=lambda x: x["match"]["score"], reverse=True)
    elif sort == "engagement":
        items.sort(key=lambda x: x["engagement_rate"], reverse=True)
    elif sort == "views":
        items.sort(key=lambda x: x["avg_views"], reverse=True)
    elif sort == "budget":
        items.sort(key=lambda x: x["starting_budget"] if x["starting_budget"] is not None else 10**9)
    else:
        items.sort(key=lambda x: x["followers"], reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paged = items[start : start + page_size]
    return {"items": paged, "total": total, "page": page, "page_size": page_size}


@router.get(
    "/creators/{creator_id}",
    response_model=CreatorProfileOut,
    summary="Get public creator profile detail",
    responses={404: STANDARD_ERROR_RESPONSES[404]},
)
def get_creator_detail(
    creator_id: int,
    campaign_id: int | None = None,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    cp = db.query(CreatorProfile).filter((CreatorProfile.user_id == creator_id) | (CreatorProfile.id == creator_id)).first()
    if not cp:
        fail(404, "Creator profile not found")
    data = serialize_creator_profile(cp, include_private=False)
    if campaign_id:
        camp = db.get(Campaign, campaign_id)
        if camp and (not user or user.role != "brand" or camp.brand_id == user.id):
            past_eng = get_creator_past_avg_engagement(db, cp.user_id)
            data["match"] = compute_match(cp, camp, past_eng)
    return data
