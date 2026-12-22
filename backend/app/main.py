from fastapi import APIRouter, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm.exc import StaleDataError
from app.core.config import get_settings
from app.core.errors import error_response
from app.routers import analytics_ai_meta, applications, auth, campaigns, collaborations, profiles

settings = get_settings()
app = FastAPI(title="CollabOS AI", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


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


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    settings = get_settings()
    if settings.APP_ENV == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response


@app.middleware("http")
async def csrf_origin_check(request: Request, call_next):
    # Enforce CSRF protection for state-changing methods
    if request.method in ("POST", "PUT", "DELETE", "PATCH"):
        settings = get_settings()
        origin = request.headers.get("origin")
        referer = request.headers.get("referer")
        if origin and origin not in settings.CORS_ORIGINS:
            from app.core.errors import fail
            fail(403, "Invalid origin for state-changing request")
        if referer:
            referer_host = referer.split("/")[2] if "//" in referer else referer
            allowed_hosts = [o.replace("https://", "").replace("http://", "") for o in settings.CORS_ORIGINS]
            if referer_host not in allowed_hosts:
                from app.core.errors import fail
                fail(403, "Invalid referer for state-changing request")
    return await call_next(request)


api_router = APIRouter(prefix="/api")
api_router.include_router(auth.router)
api_router.include_router(profiles.router)
api_router.include_router(campaigns.router)
api_router.include_router(applications.router)
api_router.include_router(collaborations.router)
api_router.include_router(analytics_ai_meta.router)

app.include_router(api_router)
