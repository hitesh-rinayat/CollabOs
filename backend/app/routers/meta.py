from fastapi import APIRouter
from app.core.config import get_settings
from app.core.constants import CITIES, COMPENSATION_TYPES, DELIVERABLE_TYPES, INDUSTRIES, LANGUAGES, NICHES
from app.schemas import HealthResponse, MetaCategoriesResponse
from app.services.ai import get_ai_status

router = APIRouter(tags=["meta"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Service health, demo account flag, and AI provider mode",
)
def health():
    settings = get_settings()
    return {
        "status": "ok",
        "demo_accounts": settings.ENABLE_DEMO_ACCOUNTS,
        "ai": get_ai_status(),
    }


@router.get(
    "/meta/categories",
    response_model=MetaCategoriesResponse,
    summary="Get supported niches, industries, languages, cities, deliverables, and compensation types",
)
def get_meta_categories():
    return {
        "niches": NICHES,
        "industries": INDUSTRIES,
        "languages": LANGUAGES,
        "cities": CITIES,
        "deliverable_types": DELIVERABLE_TYPES,
        "compensation_types": COMPENSATION_TYPES,
    }
