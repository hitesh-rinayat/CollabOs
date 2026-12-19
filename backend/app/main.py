from fastapi import APIRouter, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm.exc import StaleDataError
from app.core.config import get_settings
from app.core.errors import error_response
from app.routers import (
    ai,
    analytics,
    applications,
    auth,
    campaigns,
    collaborations,
    dashboard,
    invitations,
    meta,
    metrics,
    notifications,
    payments,
    profiles,
    proposals,
    saved,
    submissions,
)

OPENAPI_TAGS = [
    {"name": "auth", "description": "Registration, login, logout, session identity, password & notification preferences."},
    {"name": "profiles", "description": "Brand and creator profile management and public creator directory search."},
    {"name": "campaigns", "description": "Campaign creation, publishing, closing, marketplace browsing, and match scoring."},
    {"name": "applications", "description": "Creator applications, brand review (shortlist/reject/accept), and workspace creation."},
    {"name": "proposals", "description": "Append-only negotiation proposals and counter-offers."},
    {"name": "invitations", "description": "Direct brand-to-creator campaign invitations."},
    {"name": "saved", "description": "Brand creator shortlist and creator saved campaigns."},
    {"name": "collaborations", "description": "Shared collaboration room, lifecycle state transitions, deliverables, references, publication, and messages."},
    {"name": "submissions", "description": "Versioned content draft uploads, brand approvals, revision requests, and comments."},
    {"name": "payments", "description": "Payment tracking only (agreed fee, installments, overdue computation, invoice acknowledgment)."},
    {"name": "metrics", "description": "Manual post-campaign performance metric snapshots and computed engagement rate."},
    {"name": "analytics", "description": "Aggregated Brand and Creator analytics with source labels and date/campaign filters."},
    {"name": "dashboard", "description": "Role-specific dashboard KPIs, activity feeds, and recommended campaigns."},
    {"name": "notifications", "description": "In-app notifications and automated due/overdue reminder sync."},
    {"name": "ai", "description": "AI Brief Assistant, NL Creator Matching, Creator Studio, Insights, Assistant, and Video/Script Analyzer."},
    {"name": "meta", "description": "Service health check and reference metadata (cities, niches, industries, languages)."},
]

settings = get_settings()
app = FastAPI(
    title="CollabOS AI API",
    version="1.0.0",
    description=(
        "Two-sided creator–brand collaboration management API.\n\n"
        "- Authentication uses an `httpOnly` `session` cookie and/or `Authorization: Bearer <token>`.\n"
        "- Payment endpoints are tracking-only (no money is processed or transferred).\n"
        "- Social platform APIs are not connected; creator stats are self-reported and post metrics are manually entered."
    ),
    openapi_tags=OPENAPI_TAGS,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
        tags=OPENAPI_TAGS,
    )
    components = schema.setdefault("components", {})
    security_schemes = components.setdefault("securitySchemes", {})
    security_schemes["BearerAuth"] = {
        "type": "http",
        "scheme": "bearer",
        "bearerFormat": "JWT",
        "description": "JWT access token returned by /api/auth/login or /api/auth/register",
    }
    security_schemes["SessionCookie"] = {
        "type": "apiKey",
        "in": "cookie",
        "name": "session",
        "description": "httpOnly session cookie set automatically on login/register",
    }
    app.openapi_schema = schema
    return app.openapi_schema


app.openapi = custom_openapi


@app.exception_handler(HTTPException)
async def http_exception_handler(_: Request, exc: HTTPException):
    if isinstance(exc.detail, dict):
        return error_response(exc.status_code, exc.detail.get("message", "Request failed"), exc.detail.get("fields"))
    return error_response(exc.status_code, str(exc.detail))


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_: Request, exc: RequestValidationError):
    fields = {}
    messages = []
    for err in exc.errors():
        loc = str(err["loc"][-1]) if err.get("loc") else "input"
        msg = err.get("msg", "Invalid value")
        fields[loc] = msg
        messages.append(f"{loc}: {msg}")
    return error_response(422, "; ".join(messages), fields)


@app.exception_handler(IntegrityError)
@app.exception_handler(StaleDataError)
async def conflict_exception_handler(_: Request, __: Exception):
    return error_response(409, "Record already exists or was modified concurrently. Refresh and try again.")


api_router = APIRouter(prefix="/api")
api_router.include_router(auth.router)
api_router.include_router(profiles.router)
api_router.include_router(campaigns.router)
api_router.include_router(applications.router)
api_router.include_router(proposals.router)
api_router.include_router(invitations.router)
api_router.include_router(saved.router)
api_router.include_router(collaborations.router)
api_router.include_router(submissions.router)
api_router.include_router(payments.router)
api_router.include_router(metrics.router)
api_router.include_router(analytics.router)
api_router.include_router(dashboard.router)
api_router.include_router(notifications.router)
api_router.include_router(ai.router)
api_router.include_router(meta.router)

app.include_router(api_router)
