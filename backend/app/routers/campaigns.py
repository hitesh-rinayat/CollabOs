from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.core.constants import INDUSTRY_TO_IMAGE_KEY
from app.core.deps import get_optional_user, require_role
from app.core.errors import fail
from app.db.session import get_db
from app.models.entities import (
    BrandProfile,
    Campaign,
    CampaignApplication,
    Collaboration,
    CreatorProfile,
    User,
)
from app.schemas import (
    CampaignCreateUpdate,
    CampaignListResponse,
    CampaignMatchesResponse,
    CampaignOut,
    STANDARD_ERROR_RESPONSES,
)
from app.services.matching import compute_match, get_creator_past_avg_engagement
from app.services.notifications import create_notification
from app.services.workflow import log_activity
from app.utils.serializers import serialize_campaign, serialize_creator_profile

router = APIRouter(prefix="/campaigns", tags=["campaigns"])


def _get_brand_profile(db: Session, brand_id: int) -> BrandProfile | None:
    return db.query(BrandProfile).filter_by(user_id=brand_id).first()


def _notify_matching_creators(db: Session, campaign: Campaign) -> None:
    creators = db.query(CreatorProfile).all()
    for cp in creators:
        m = compute_match(cp, campaign, get_creator_past_avg_engagement(db, cp.user_id))
        if m["score"] >= 70:
            create_notification(
                db,
                cp.user_id,
                "campaign_recommended",
                f"New {m['score']}% match campaign: {campaign.title}",
                f"Published in {campaign.city} for {campaign.preferred_niche} creators.",
                f"/creator/campaigns/{campaign.id}",
            )


@router.post(
    "",
    response_model=CampaignOut,
    summary="Create a new brand campaign",
    description="Creates a draft or immediately published campaign and notifies matching creators when published.",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 422: STANDARD_ERROR_RESPONSES[422]},
)
def create_campaign(
    payload: CampaignCreateUpdate,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    img_key = payload.cover_image_key or INDUSTRY_TO_IMAGE_KEY.get(payload.industry, "hero.studio")
    status = "published" if payload.publish_now else "draft"
    c = Campaign(
        brand_id=user.id,
        title=payload.title,
        description=payload.description,
        industry=payload.industry,
        objective=payload.objective,
        product_service=payload.product_service,
        target_audience=payload.target_audience,
        preferred_niche=payload.preferred_niche,
        city=payload.city,
        state=payload.state,
        platform=payload.platform,
        min_followers=payload.min_followers,
        max_followers=payload.max_followers,
        language=payload.language,
        min_engagement_rate=payload.min_engagement_rate,
        deliverables=[d.model_dump() for d in payload.deliverables],
        compensation_type=payload.compensation_type,
        budget_min=payload.budget_min,
        budget_max=payload.budget_max,
        product_details=payload.product_details,
        application_deadline=payload.application_deadline,
        start_date=payload.start_date,
        submission_deadline=payload.submission_deadline,
        publication_deadline=payload.publication_deadline,
        status=status,
        cover_image_key=img_key,
    )
    db.add(c)
    db.flush()
    log_activity(db, user.id, "campaign", c.id, "campaign_created", None, status)
    if status == "published":
        _notify_matching_creators(db, c)
    db.commit()
    db.refresh(c)
    return serialize_campaign(c, _get_brand_profile(db, c.brand_id))


@router.get(
    "/mine",
    response_model=CampaignListResponse,
    summary="List campaigns owned by the authenticated brand",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
def list_my_campaigns(
    status: str = "",
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    q = db.query(Campaign).filter_by(brand_id=user.id)
    if status:
        q = q.filter_by(status=status)
    rows = q.order_by(Campaign.created_at.desc()).all()
    bp = _get_brand_profile(db, user.id)
    items = []
    for c in rows:
        item = serialize_campaign(c, bp)
        item["applications_count"] = db.query(CampaignApplication).filter_by(campaign_id=c.id).count()
        item["collaborations_count"] = db.query(Collaboration).filter_by(campaign_id=c.id).count()
        items.append(item)
    return {"items": items, "total": len(items)}


@router.get(
    "",
    response_model=CampaignListResponse,
    summary="Browse published marketplace campaigns",
    description="Filter, search, sort, and paginate published campaigns. When authenticated as a creator, includes deterministic match scores and application status.",
)
def list_marketplace_campaigns(
    q: str = "",
    city: str = "",
    niche: str = "",
    industry: str = "",
    platform: str = "",
    compensation_type: str = "",
    min_budget: int | None = None,
    include_closed: bool = False,
    sort: str = "newest",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    query = db.query(Campaign)
    if include_closed:
        query = query.filter(Campaign.status.in_(["published", "closed"]))
    else:
        query = query.filter(Campaign.status == "published")

    if q.strip():
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Campaign.title.ilike(like),
                Campaign.description.ilike(like),
                Campaign.preferred_niche.ilike(like),
                Campaign.city.ilike(like),
                Campaign.industry.ilike(like),
            )
        )
    if city.strip():
        query = query.filter(Campaign.city.ilike(f"%{city.strip()}%"))
    if niche.strip():
        query = query.filter(Campaign.preferred_niche.ilike(f"%{niche.strip()}%"))
    if industry.strip():
        query = query.filter(Campaign.industry.ilike(f"%{industry.strip()}%"))
    if platform.strip():
        query = query.filter(Campaign.platform == platform.strip())
    if compensation_type.strip():
        query = query.filter(Campaign.compensation_type == compensation_type.strip())
    if min_budget is not None:
        query = query.filter(Campaign.budget_max >= min_budget)

    rows = query.all()
    brand_profiles = {bp.user_id: bp for bp in db.query(BrandProfile).all()}
    creator_profile = user.creator_profile if user and user.role == "creator" else None
    past_eng = get_creator_past_avg_engagement(db, user.id) if creator_profile else None
    my_apps = (
        {a.campaign_id: a for a in db.query(CampaignApplication).filter_by(creator_id=user.id).all()}
        if creator_profile
        else {}
    )

    items = []
    for c in rows:
        item = serialize_campaign(c, brand_profiles.get(c.brand_id))
        if creator_profile:
            item["match"] = compute_match(creator_profile, c, past_eng)
            app_row = my_apps.get(c.id)
            item["application_status"] = app_row.status if app_row else None
            item["application_id"] = app_row.id if app_row else None
        items.append(item)

    if sort == "best_match" and creator_profile:
        items.sort(key=lambda x: x.get("match", {}).get("score", 0), reverse=True)
    elif sort == "budget":
        items.sort(key=lambda x: x["budget_max"], reverse=True)
    elif sort == "deadline":
        items.sort(key=lambda x: x["application_deadline"] or "9999")
    else:
        items.sort(key=lambda x: x["created_at"] or "", reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    return {"items": items[start : start + page_size], "total": total, "page": page, "page_size": page_size}


@router.get(
    "/{campaign_id}",
    response_model=CampaignOut,
    summary="Get campaign details",
    responses={404: STANDARD_ERROR_RESPONSES[404]},
)
def get_campaign_detail(
    campaign_id: int,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    c = db.get(Campaign, campaign_id)
    if not c:
        fail(404, "Campaign not found")
    if c.status == "draft" and (not user or user.id != c.brand_id):
        fail(404, "Campaign not found")
    bp = _get_brand_profile(db, c.brand_id)
    data = serialize_campaign(c, bp)
    data["brand_description"] = bp.description if bp else ""
    data["brand_website"] = bp.website if bp else ""
    if user and user.role == "creator" and user.creator_profile:
        data["match"] = compute_match(user.creator_profile, c, get_creator_past_avg_engagement(db, user.id))
        app_row = db.query(CampaignApplication).filter_by(campaign_id=c.id, creator_id=user.id).first()
        data["application_status"] = app_row.status if app_row else None
        data["application_id"] = app_row.id if app_row else None
    if user and user.role == "brand" and user.id == c.brand_id:
        data["applications_count"] = db.query(CampaignApplication).filter_by(campaign_id=c.id).count()
        data["collaborations_count"] = db.query(Collaboration).filter_by(campaign_id=c.id).count()
    return data


@router.put(
    "/{campaign_id}",
    response_model=CampaignOut,
    summary="Update an existing campaign",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
        422: STANDARD_ERROR_RESPONSES[422],
    },
)
def update_campaign(
    campaign_id: int,
    payload: CampaignCreateUpdate,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    c = db.get(Campaign, campaign_id)
    if not c:
        fail(404, "Campaign not found")
    if c.brand_id != user.id:
        fail(403, "You can only edit your own campaigns")

    has_collabs = db.query(Collaboration).filter_by(campaign_id=c.id).count() > 0
    if has_collabs and (payload.compensation_type != c.compensation_type or payload.preferred_niche != c.preferred_niche):
        fail(409, "Compensation type and preferred niche cannot be changed after collaborations have started.")

    c.title = payload.title
    c.description = payload.description
    c.industry = payload.industry
    c.objective = payload.objective
    c.product_service = payload.product_service
    c.target_audience = payload.target_audience
    c.preferred_niche = payload.preferred_niche
    c.city = payload.city
    c.state = payload.state
    c.platform = payload.platform
    c.min_followers = payload.min_followers
    c.max_followers = payload.max_followers
    c.language = payload.language
    c.min_engagement_rate = payload.min_engagement_rate
    c.deliverables = [d.model_dump() for d in payload.deliverables]
    c.compensation_type = payload.compensation_type
    c.budget_min = payload.budget_min
    c.budget_max = payload.budget_max
    c.product_details = payload.product_details
    c.application_deadline = payload.application_deadline
    c.start_date = payload.start_date
    c.submission_deadline = payload.submission_deadline
    c.publication_deadline = payload.publication_deadline
    if payload.cover_image_key:
        c.cover_image_key = payload.cover_image_key
    if payload.publish_now and c.status == "draft":
        c.status = "published"
        _notify_matching_creators(db, c)
    db.commit()
    db.refresh(c)
    return serialize_campaign(c, _get_brand_profile(db, c.brand_id))


@router.post(
    "/{campaign_id}/publish",
    response_model=CampaignOut,
    summary="Publish a draft campaign",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
    },
)
def publish_campaign(
    campaign_id: int,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    c = db.get(Campaign, campaign_id)
    if not c:
        fail(404, "Campaign not found")
    if c.brand_id != user.id:
        fail(403, "You can only publish your own campaigns")
    if c.status == "closed":
        fail(409, "Closed campaigns cannot be re-published directly.")
    prev = c.status
    c.status = "published"
    log_activity(db, user.id, "campaign", c.id, "campaign_published", prev, "published")
    if prev != "published":
        _notify_matching_creators(db, c)
    db.commit()
    return serialize_campaign(c, _get_brand_profile(db, c.brand_id))


@router.post(
    "/{campaign_id}/close",
    response_model=CampaignOut,
    summary="Close a campaign to new applications",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def close_campaign(
    campaign_id: int,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    c = db.get(Campaign, campaign_id)
    if not c:
        fail(404, "Campaign not found")
    if c.brand_id != user.id:
        fail(403, "You can only close your own campaigns")
    prev = c.status
    c.status = "closed"
    log_activity(db, user.id, "campaign", c.id, "campaign_closed", prev, "closed")
    db.commit()
    return serialize_campaign(c, _get_brand_profile(db, c.brand_id))


@router.get(
    "/{campaign_id}/matches",
    response_model=CampaignMatchesResponse,
    summary="Get deterministically ranked creator matches for a campaign",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def get_campaign_matches(
    campaign_id: int,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    c = db.get(Campaign, campaign_id)
    if not c:
        fail(404, "Campaign not found")
    if c.brand_id != user.id:
        fail(403, "You can only view matches for your own campaigns")

    creators = db.query(CreatorProfile).all()
    ranked = []
    for cp in creators:
        item = serialize_creator_profile(cp, include_private=False)
        item["match"] = compute_match(cp, c, get_creator_past_avg_engagement(db, cp.user_id))
        ranked.append(item)
    ranked.sort(key=lambda x: x["match"]["score"], reverse=True)
    return {"items": ranked, "total": len(ranked)}
