from typing import Any
from sqlalchemy.orm import Session
from app.core.constants import INDUSTRY_TO_IMAGE_KEY
from app.db.base import utcnow
from app.models.entities import BrandProfile, CreatorProfile, User

BRAND_COVER_MAP = {
    "category.cafe": "/images/food.jpg",
    "category.fashion": "/images/fashion.jpg",
    "category.fitness": "/images/fitness.jpg",
    "category.beauty": "/images/beauty.jpg",
    "category.travel": "/images/travel.jpg",
    "hero.studio": "/images/studio.jpg",
}

CREATOR_AVATAR_MAP = {
    "Food": "/images/food.jpg",
    "Fashion": "/images/fashion.jpg",
    "Fitness": "/images/fitness.jpg",
    "Travel": "/images/travel.jpg",
    "Beauty": "/images/beauty.jpg",
}


def create_user_with_profile(
    db: Session,
    *,
    email: str,
    password_hash: str,
    full_name: str,
    role: str,
    city: str,
    state: str,
    profile_data: dict[str, Any] | None = None,
    auth_provider: str = "local",
    google_sub: str | None = None,
) -> User:
    user = User(
        email=email.lower().strip(),
        password_hash=password_hash,
        full_name=full_name,
        role=role,
        city=city,
        state=state,
        auth_provider=auth_provider,
        google_sub=google_sub,
        last_login_at=utcnow(),
    )
    db.add(user)
    db.flush()

    p = profile_data or {}
    if role == "brand":
        cat = str(p.get("category") or "Food & Cafe")
        img_key = INDUSTRY_TO_IMAGE_KEY.get(cat, "hero.studio")
        bp = BrandProfile(
            user_id=user.id,
            business_name=str(p.get("business_name") or full_name)[:150],
            category=cat[:100],
            description=str(p.get("description") or "")[:4000],
            location=str(p.get("location") or f"{city}, {state}")[:150],
            website=str(p.get("website") or "")[:300],
            social_url=str(p.get("social_url") or "")[:300],
            contact_person=str(p.get("contact_person") or full_name)[:120],
            contact_phone=str(p.get("contact_phone") or "")[:30],
            cover_url=BRAND_COVER_MAP.get(img_key, "/images/studio.jpg"),
            is_verified=False,
        )
        db.add(bp)
    else:
        raw_langs = p.get("languages")
        if isinstance(raw_langs, str):
            langs = [x.strip() for x in raw_langs.split(",") if x.strip()]
        elif isinstance(raw_langs, list):
            langs = [str(x).strip() for x in raw_langs if str(x).strip()]
        else:
            langs = ["Hindi", "English"]

        raw_links = p.get("portfolio_links")
        if isinstance(raw_links, str):
            links = [x.strip() for x in raw_links.split(",") if x.strip()]
        elif isinstance(raw_links, list):
            links = [str(x).strip() for x in raw_links if str(x).strip()]
        else:
            links = []

        niche = str(p.get("niche") or "Food")
        cp = CreatorProfile(
            user_id=user.id,
            display_name=str(p.get("display_name") or full_name)[:150],
            niche=niche[:100],
            city=city,
            state=state,
            instagram_url=str(p.get("instagram_url") or "")[:300],
            youtube_url=str(p.get("youtube_url") or "")[:300],
            followers=int(p.get("followers") or 0),
            avg_views=int(p.get("avg_views") or 0),
            engagement_rate=float(p.get("engagement_rate") or 0.0),
            stats_source="self_reported",
            languages=langs,
            collab_preferences=str(p.get("collab_preferences") or "")[:2000],
            audience_info=p.get("audience_info") if isinstance(p.get("audience_info"), dict) else {},
            portfolio_links=links,
            starting_budget=int(p["starting_budget"]) if p.get("starting_budget") not in (None, "") else None,
            bio=str(p.get("bio") or "")[:4000],
            avatar_url=CREATOR_AVATAR_MAP.get(niche, "/images/studio.jpg"),
            is_verified=False,
        )
        db.add(cp)

    return user
