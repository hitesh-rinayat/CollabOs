from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session
from app.core.constants import INDUSTRY_TO_IMAGE_KEY
from app.core.deps import get_current_user
from app.core.errors import fail
from app.core.security import (
    clear_session_cookie,
    create_access_token,
    hash_password,
    rate_limit,
    set_session_cookie,
    verify_password,
)
from app.db.base import utcnow
from app.db.session import get_db
from app.models.entities import BrandProfile, CreatorProfile, User
from app.schemas import (
    ChangePasswordRequest,
    LoginRequest,
    NotificationPrefsRequest,
    NotificationPrefsResponse,
    OkResponse,
    RegisterRequest,
    STANDARD_ERROR_RESPONSES,
    UserResponse,
)
from app.utils.serializers import serialize_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=UserResponse,
    summary="Register a new Brand or Creator account",
    description="Creates a user account along with its role-specific Brand or Creator profile, sets an httpOnly session cookie, and returns the user payload with an access token.",
    responses={409: STANDARD_ERROR_RESPONSES[409], 422: STANDARD_ERROR_RESPONSES[422]},
)
def register(payload: RegisterRequest, response: Response, request: Request, db: Session = Depends(get_db)):
    rate_limit(request, "register", 20)
    email_norm = payload.email.lower()
    if db.query(User).filter(User.email == email_norm).first():
        fail(409, "An account with this email already exists.", {"email": "Email already registered"})

    user = User(
        email=email_norm,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role=payload.role,
        city=payload.city,
        state=payload.state,
        last_login_at=utcnow(),
    )
    db.add(user)
    db.flush()

    p = payload.profile or {}
    if payload.role == "brand":
        cat = str(p.get("category") or "Food & Cafe")
        img_key = INDUSTRY_TO_IMAGE_KEY.get(cat, "hero.studio")
        cover_map = {
            "category.cafe": "/images/food.jpg",
            "category.fashion": "/images/fashion.jpg",
            "category.fitness": "/images/fitness.jpg",
            "category.beauty": "/images/beauty.jpg",
            "category.travel": "/images/travel.jpg",
            "hero.studio": "/images/studio.jpg",
        }
        bp = BrandProfile(
            user_id=user.id,
            business_name=str(p.get("business_name") or payload.full_name)[:150],
            category=cat[:100],
            description=str(p.get("description") or "")[:4000],
            location=str(p.get("location") or f"{payload.city}, {payload.state}")[:150],
            website=str(p.get("website") or "")[:300],
            social_url=str(p.get("social_url") or "")[:300],
            contact_person=str(p.get("contact_person") or payload.full_name)[:120],
            contact_phone=str(p.get("contact_phone") or "")[:30],
            cover_url=cover_map.get(img_key, "/images/studio.jpg"),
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
        niche_img = {
            "Food": "/images/food.jpg",
            "Fashion": "/images/fashion.jpg",
            "Fitness": "/images/fitness.jpg",
            "Travel": "/images/travel.jpg",
            "Beauty": "/images/beauty.jpg",
        }.get(niche, "/images/studio.jpg")
        cp = CreatorProfile(
            user_id=user.id,
            display_name=str(p.get("display_name") or payload.full_name)[:150],
            niche=niche[:100],
            city=payload.city,
            state=payload.state,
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
            avatar_url=niche_img,
            is_verified=False,
        )
        db.add(cp)

    db.commit()
    db.refresh(user)
    set_session_cookie(response, user.id, user.generation)
    data = serialize_user(user)
    data["access_token"] = create_access_token(user.id, user.generation)
    return data


@router.post(
    "/login",
    response_model=UserResponse,
    summary="Sign in with email and password",
    description="Authenticates an existing user, issues an httpOnly session cookie and Bearer JWT.",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
def login(payload: LoginRequest, response: Response, request: Request, db: Session = Depends(get_db)):
    rate_limit(request, "login", 30)
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(user.password_hash, payload.password):
        fail(401, "Invalid email or password")
    if not user.is_active:
        fail(403, "Account is inactive")
    user.last_login_at = utcnow()
    db.commit()
    set_session_cookie(response, user.id, user.generation)
    data = serialize_user(user)
    data["access_token"] = create_access_token(user.id, user.generation)
    return data


@router.post(
    "/logout",
    response_model=OkResponse,
    summary="Sign out and invalidate active tokens",
    responses={401: STANDARD_ERROR_RESPONSES[401]},
)
def logout(response: Response, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.generation += 1
    db.commit()
    clear_session_cookie(response)
    return {"ok": True}


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current authenticated user and profile",
    responses={401: STANDARD_ERROR_RESPONSES[401]},
)
def me(user: User = Depends(get_current_user)):
    return serialize_user(user)


@router.post(
    "/change-password",
    response_model=OkResponse,
    summary="Update account password",
    responses={401: STANDARD_ERROR_RESPONSES[401], 422: STANDARD_ERROR_RESPONSES[422]},
)
def change_password(
    payload: ChangePasswordRequest,
    response: Response,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(user.password_hash, payload.current_password):
        fail(401, "Current password is incorrect", {"current_password": "Incorrect current password"})
    user.password_hash = hash_password(payload.new_password)
    user.generation += 1
    db.commit()
    set_session_cookie(response, user.id, user.generation)
    return {"ok": True, "message": "Password updated successfully."}


@router.put(
    "/notification-prefs",
    response_model=NotificationPrefsResponse,
    summary="Update in-app notification preferences",
    responses={401: STANDARD_ERROR_RESPONSES[401]},
)
def update_notification_prefs(
    payload: NotificationPrefsRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user.notification_prefs = payload.model_dump()
    db.commit()
    return {"ok": True, "notification_prefs": user.notification_prefs}
