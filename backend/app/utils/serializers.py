from app.models.entities import (
    BrandProfile,
    Campaign,
    CampaignApplication,
    Collaboration,
    CreatorProfile,
    User,
)


def serialize_user(user: User) -> dict:
    profile: dict = {}
    if user.role == "brand" and user.brand_profile:
        bp = user.brand_profile
        profile = {
            "id": bp.id,
            "business_name": bp.business_name,
            "category": bp.category,
            "description": bp.description,
            "location": bp.location,
            "website": bp.website,
            "social_url": bp.social_url,
            "contact_person": bp.contact_person,
            "contact_phone": bp.contact_phone,
            "cover_url": bp.cover_url,
            "is_verified": False,
        }
    elif user.role == "creator" and user.creator_profile:
        cp = user.creator_profile
        profile = serialize_creator_profile(cp, include_private=True)
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "city": user.city,
        "state": user.state,
        "auth_provider": getattr(user, "auth_provider", "local"),
        "is_active": user.is_active,
        "is_sample": user.is_sample,
        "notification_prefs": user.notification_prefs,
        "profile": profile,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


def serialize_brand_profile(bp: BrandProfile, include_contact: bool = False) -> dict:
    data = {
        "id": bp.id,
        "user_id": bp.user_id,
        "business_name": bp.business_name,
        "category": bp.category,
        "description": bp.description,
        "location": bp.location,
        "website": bp.website,
        "social_url": bp.social_url,
        "cover_url": bp.cover_url,
        "is_verified": False,
        "is_sample": bp.is_sample,
    }
    if include_contact:
        data["contact_person"] = bp.contact_person
        data["contact_phone"] = bp.contact_phone
    return data


def serialize_creator_profile(cp: CreatorProfile, include_private: bool = False) -> dict:
    data = {
        "id": cp.id,
        "user_id": cp.user_id,
        "display_name": cp.display_name,
        "niche": cp.niche,
        "secondary_niches": cp.secondary_niches or [],
        "city": cp.city,
        "state": cp.state,
        "instagram_url": cp.instagram_url,
        "youtube_url": cp.youtube_url,
        "followers": cp.followers,
        "avg_views": cp.avg_views,
        "engagement_rate": cp.engagement_rate,
        "stats_source": cp.stats_source or "self_reported",
        "languages": cp.languages or [],
        "collab_preferences": cp.collab_preferences,
        "audience_info": cp.audience_info or {},
        "portfolio_links": cp.portfolio_links or [],
        "starting_budget": cp.starting_budget,
        "bio": cp.bio,
        "avatar_url": cp.avatar_url,
        "is_verified": False,
        "is_sample": cp.is_sample,
    }
    if include_private and cp.user:
        data["email"] = cp.user.email
        data["full_name"] = cp.user.full_name
    return data


def serialize_campaign(c: Campaign, brand_profile: BrandProfile | None = None) -> dict:
    return {
        "id": c.id,
        "brand_id": c.brand_id,
        "brand_name": brand_profile.business_name if brand_profile else "Brand",
        "brand_category": brand_profile.category if brand_profile else c.industry,
        "brand_location": brand_profile.location if brand_profile else f"{c.city}, {c.state}",
        "title": c.title,
        "description": c.description,
        "industry": c.industry,
        "objective": c.objective,
        "product_service": c.product_service,
        "target_audience": c.target_audience,
        "preferred_niche": c.preferred_niche,
        "city": c.city,
        "state": c.state,
        "platform": c.platform,
        "min_followers": c.min_followers,
        "max_followers": c.max_followers,
        "language": c.language,
        "min_engagement_rate": c.min_engagement_rate,
        "deliverables": c.deliverables or [],
        "compensation_type": c.compensation_type,
        "budget_min": c.budget_min,
        "budget_max": c.budget_max,
        "product_details": c.product_details,
        "application_deadline": c.application_deadline.isoformat() if c.application_deadline else None,
        "start_date": c.start_date.isoformat() if c.start_date else None,
        "submission_deadline": c.submission_deadline.isoformat() if c.submission_deadline else None,
        "publication_deadline": c.publication_deadline.isoformat() if c.publication_deadline else None,
        "status": c.status,
        "cover_image_key": c.cover_image_key,
        "is_sample": c.is_sample,
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }


def serialize_application(app_row: CampaignApplication) -> dict:
    return {
        "id": app_row.id,
        "campaign_id": app_row.campaign_id,
        "creator_id": app_row.creator_id,
        "status": app_row.status,
        "proposed_price": app_row.proposed_price,
        "content_concept": app_row.content_concept,
        "proposed_deliverables": app_row.proposed_deliverables,
        "expected_timeline": app_row.expected_timeline,
        "portfolio_links": app_row.portfolio_links or [],
        "rejection_reason": app_row.rejection_reason,
        "is_sample": app_row.is_sample,
        "created_at": app_row.created_at.isoformat() if app_row.created_at else None,
    }


def serialize_collaboration(col: Collaboration) -> dict:
    return {
        "id": col.id,
        "campaign_id": col.campaign_id,
        "brand_id": col.brand_id,
        "creator_id": col.creator_id,
        "application_id": col.application_id,
        "status": col.status,
        "agreed_amount": col.agreed_amount,
        "compensation_type": col.compensation_type,
        "product_details": col.product_details,
        "advance_amount": col.advance_amount,
        "deliverables_summary": col.deliverables_summary,
        "publication_url": col.publication_url,
        "published_at": col.published_at.isoformat() if col.published_at else None,
        "completion_note": col.completion_note,
        "started_at": col.started_at.isoformat() if col.started_at else None,
        "completed_at": col.completed_at.isoformat() if col.completed_at else None,
        "is_sample": col.is_sample,
        "created_at": col.created_at.isoformat() if col.created_at else None,
    }
