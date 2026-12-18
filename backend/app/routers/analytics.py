from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.deps import require_role
from app.db.session import get_db
from app.models.entities import User
from app.schemas import BrandAnalyticsResponse, CreatorAnalyticsResponse, STANDARD_ERROR_RESPONSES
from app.services.analytics import get_brand_analytics, get_creator_analytics

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get(
    "/brand",
    response_model=BrandAnalyticsResponse,
    summary="Get brand expenditure, views, engagement rate, and campaign comparison analytics",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
def analytics_brand(
    start_date: str = "",
    end_date: str = "",
    campaign_id: int | None = None,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    return get_brand_analytics(db, user.id, start_date or None, end_date or None, campaign_id)


@router.get(
    "/creator",
    response_model=CreatorAnalyticsResponse,
    summary="Get creator earnings, views, engagement rate, and collaboration analytics",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
def analytics_creator(
    start_date: str = "",
    end_date: str = "",
    campaign_id: int | None = None,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    return get_creator_analytics(db, user.id, start_date or None, end_date or None, campaign_id)
