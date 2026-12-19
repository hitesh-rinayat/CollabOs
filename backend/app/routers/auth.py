from datetime import timedelta
import secrets
from urllib.parse import quote, urlencode
import httpx
from fastapi import APIRouter, Depends, Query, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.deps import get_current_user
from app.core.errors import fail
from app.core.security import (
    clear_session_cookie,
    create_access_token,
    create_purpose_token,
    decode_purpose_token,
    generate_otp_code,
    hash_otp,
    hash_password,
    rate_limit,
    set_session_cookie,
    verify_otp_hash,
    verify_password,
)
from app.db.base import utcnow
from app.db.session import get_db
from app.models.entities import PasswordResetOTP, User
from app.schemas import (
    AuthProvidersResponse,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    GoogleCompleteRequest,
    LoginRequest,
    NotificationPrefsRequest,
    NotificationPrefsResponse,
    OkResponse,
    RegisterRequest,
    ResetPasswordRequest,
    STANDARD_ERROR_RESPONSES,
    UserResponse,
    VerifyOtpRequest,
    VerifyOtpResponse,
)
from app.services.auth_helpers import create_user_with_profile
from app.services.email import EmailDeliveryError, EmailNotConfiguredError, send_otp_email
from app.utils.serializers import serialize_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get(
    "/providers",
    response_model=AuthProvidersResponse,
    summary="Check whether Google OAuth and Gmail SMTP OTP are configured",
)
def auth_providers():
    settings = get_settings()
    return {
        "google_oauth_enabled": settings.google_oauth_configured,
        "smtp_configured": settings.smtp_configured,
    }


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

    user = create_user_with_profile(
        db,
        email=email_norm,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role=payload.role,
        city=payload.city,
        state=payload.state,
        profile_data=payload.profile,
        auth_provider="local",
    )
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
    if user.auth_provider == "google":
        user.auth_provider = "hybrid"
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


# --- Forgot Password (Gmail SMTP OTP) ---
@router.post(
    "/forgot-password/request",
    response_model=OkResponse,
    summary="Request a 6-digit password reset OTP via Gmail SMTP",
    description="Sends a 6-digit OTP valid for 10 minutes to the registered email via configured Gmail SMTP. Returns a generic success message to prevent email enumeration.",
    responses={422: STANDARD_ERROR_RESPONSES[422], 429: {"description": "Rate limited"}, 503: {"description": "Gmail SMTP not configured"}},
)
def request_password_reset_otp(
    payload: ForgotPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    rate_limit(request, "forgot_pw_request", 6)
    settings = get_settings()
    if not settings.smtp_configured:
        fail(
            503,
            "Gmail SMTP is not configured on the server. Set SMTP_USER and SMTP_PASSWORD (Gmail App Password) in backend/.env.",
        )

    email_norm = payload.email.lower()
    user = db.query(User).filter(User.email == email_norm).first()
    if user and user.is_active:
        db.query(PasswordResetOTP).filter(
            PasswordResetOTP.user_id == user.id,
            PasswordResetOTP.is_used.is_(False),
        ).update({"is_used": True})

        otp_code = generate_otp_code()
        otp_row = PasswordResetOTP(
            user_id=user.id,
            email=email_norm,
            otp_hash=hash_otp(email_norm, otp_code),
            expires_at=utcnow() + timedelta(minutes=10),
        )
        db.add(otp_row)
        db.flush()

        try:
            send_otp_email(email_norm, otp_code, user.full_name)
        except EmailNotConfiguredError as exc:
            db.rollback()
            fail(503, str(exc))
        except EmailDeliveryError as exc:
            db.rollback()
            fail(502, str(exc))

        db.commit()

    return {
        "ok": True,
        "message": "If an account with that email exists, a 6-digit OTP has been sent to your inbox.",
    }


@router.post(
    "/forgot-password/verify",
    response_model=VerifyOtpResponse,
    summary="Verify 6-digit Gmail OTP and obtain a short-lived reset token",
    responses={400: {"description": "Invalid or expired OTP"}, 422: STANDARD_ERROR_RESPONSES[422], 429: {"description": "Too many attempts"}},
)
def verify_password_reset_otp(
    payload: VerifyOtpRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    rate_limit(request, "forgot_pw_verify", 15)
    email_norm = payload.email.lower()
    otp_row = (
        db.query(PasswordResetOTP)
        .filter(PasswordResetOTP.email == email_norm, PasswordResetOTP.is_used.is_(False))
        .order_by(PasswordResetOTP.created_at.desc(), PasswordResetOTP.id.desc())
        .first()
    )
    if not otp_row:
        fail(400, "Invalid or expired OTP. Please request a new code.", {"otp": "Invalid or expired OTP"})

    now = utcnow()
    exp = otp_row.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=now.tzinfo)
    if exp < now:
        otp_row.is_used = True
        db.commit()
        fail(400, "This OTP has expired. Please request a new one.", {"otp": "OTP expired"})

    if otp_row.attempts >= 5:
        otp_row.is_used = True
        db.commit()
        fail(429, "Maximum OTP verification attempts exceeded. Please request a new code.")

    if not verify_otp_hash(email_norm, payload.otp, otp_row.otp_hash):
        otp_row.attempts += 1
        if otp_row.attempts >= 5:
            otp_row.is_used = True
        db.commit()
        fail(400, "Incorrect OTP code. Please check your email and try again.", {"otp": "Incorrect OTP"})

    user = db.get(User, otp_row.user_id)
    if not user or not user.is_active:
        fail(400, "Account is unavailable.")

    otp_row.is_used = True
    otp_row.used_at = now
    db.commit()

    reset_token = create_purpose_token(
        "password_reset",
        {"sub": str(user.id), "v": user.generation},
        expires_minutes=10,
    )
    return {"ok": True, "reset_token": reset_token, "message": "OTP verified. You may now set a new password."}


@router.post(
    "/forgot-password/reset",
    response_model=OkResponse,
    summary="Complete password reset using verified OTP reset token",
    responses={401: STANDARD_ERROR_RESPONSES[401], 422: STANDARD_ERROR_RESPONSES[422]},
)
def complete_password_reset(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    claims = decode_purpose_token(payload.reset_token, "password_reset")
    user_id = int(claims["sub"])
    generation = int(claims["v"])
    user = db.get(User, user_id)
    if not user or not user.is_active or user.generation != generation:
        fail(401, "Reset token is invalid or has already been used.")

    user.password_hash = hash_password(payload.new_password)
    if user.auth_provider == "google":
        user.auth_provider = "hybrid"
    user.generation += 1
    db.commit()
    return {"ok": True, "message": "Password reset successfully. Sign in with your new password."}


# --- Google OAuth 2.0 ---
@router.get(
    "/google/login",
    summary="Start Google OAuth 2.0 sign-in / sign-up redirect",
    description="Redirects the browser to Google's OAuth 2.0 consent screen with signed state CSRF protection.",
    responses={503: {"description": "Google OAuth is not configured"}},
)
def google_oauth_login(
    request: Request,
    role: str = Query(default="brand"),
    return_to: str = Query(default=""),
):
    rate_limit(request, "google_oauth_start", 30)
    settings = get_settings()
    if not settings.google_oauth_configured:
        fail(
            503,
            "Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env.",
        )

    safe_role = role if role in ("brand", "creator") else "brand"
    state_token = create_purpose_token(
        "google_oauth_state",
        {
            "nonce": secrets.token_urlsafe(16),
            "role": safe_role,
            "return_to": return_to if return_to.startswith("/") else "",
        },
        expires_minutes=10,
    )
    params = urlencode(
        {
            "client_id": settings.GOOGLE_CLIENT_ID,
            "redirect_uri": settings.GOOGLE_REDIRECT_URI,
            "response_type": "code",
            "scope": "openid email profile",
            "access_type": "offline",
            "prompt": "select_account",
            "state": state_token,
        }
    )
    return RedirectResponse(url=f"https://accounts.google.com/o/oauth2/v2/auth?{params}", status_code=302)


@router.get(
    "/google/callback",
    summary="Google OAuth 2.0 callback handler",
    description="Exchanges the authorization code with Google, authenticates existing users, or redirects new users to role onboarding.",
)
def google_oauth_callback(
    code: str = "",
    state: str = "",
    error: str = "",
    db: Session = Depends(get_db),
):
    settings = get_settings()
    frontend_login = f"{settings.FRONTEND_URL}/login"
    if error:
        return RedirectResponse(url=f"{frontend_login}?oauth_error={quote(error)}", status_code=302)
    if not settings.google_oauth_configured:
        return RedirectResponse(url=f"{frontend_login}?oauth_error=google_not_configured", status_code=302)
    if not code or not state:
        return RedirectResponse(url=f"{frontend_login}?oauth_error=missing_code_or_state", status_code=302)

    try:
        state_claims = decode_purpose_token(state, "google_oauth_state")
    except Exception:
        return RedirectResponse(url=f"{frontend_login}?oauth_error=invalid_oauth_state", status_code=302)

    try:
        with httpx.Client(timeout=15.0) as client:
            token_resp = client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "code": code,
                    "client_id": settings.GOOGLE_CLIENT_ID,
                    "client_secret": settings.GOOGLE_CLIENT_SECRET,
                    "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                    "grant_type": "authorization_code",
                },
            )
            token_resp.raise_for_status()
            access_token = token_resp.json().get("access_token")
            if not access_token:
                return RedirectResponse(url=f"{frontend_login}?oauth_error=missing_access_token", status_code=302)

            userinfo_resp = client.get(
                "https://openidconnect.googleapis.com/v1/userinfo",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            userinfo_resp.raise_for_status()
            info = userinfo_resp.json()
    except httpx.HTTPError:
        return RedirectResponse(url=f"{frontend_login}?oauth_error=google_exchange_failed", status_code=302)

    google_sub = str(info.get("sub") or "")
    email = str(info.get("email") or "").lower().strip()
    email_verified = bool(info.get("email_verified"))
    full_name = str(info.get("name") or email.split("@")[0] or "CollabOS User").strip()

    if not google_sub or not email or not email_verified:
        return RedirectResponse(url=f"{frontend_login}?oauth_error=unverified_google_email", status_code=302)

    user = db.query(User).filter((User.google_sub == google_sub) | (User.email == email)).first()
    if user:
        if not user.is_active:
            return RedirectResponse(url=f"{frontend_login}?oauth_error=account_inactive", status_code=302)
        if not user.google_sub:
            user.google_sub = google_sub
            user.auth_provider = "hybrid" if user.password_hash.startswith("$argon2") else "google"
        user.last_login_at = utcnow()
        db.commit()

        ret = str(state_claims.get("return_to") or "")
        dest = ret if ret.startswith(f"/{user.role}/") else f"/{user.role}/overview"
        redir = RedirectResponse(url=f"{settings.FRONTEND_URL}{dest}", status_code=302)
        set_session_cookie(redir, user.id, user.generation)
        return redir

    onboarding_token = create_purpose_token(
        "google_onboarding",
        {
            "email": email,
            "full_name": full_name[:120],
            "google_sub": google_sub,
            "preferred_role": state_claims.get("role", "brand"),
        },
        expires_minutes=15,
    )
    return RedirectResponse(
        url=f"{settings.FRONTEND_URL}/auth/google-onboarding?token={quote(onboarding_token)}",
        status_code=302,
    )


@router.get(
    "/google/onboarding-info",
    summary="Read verified Google profile details from an onboarding token",
    responses={401: STANDARD_ERROR_RESPONSES[401]},
)
def google_onboarding_info(token: str = Query(...)):
    claims = decode_purpose_token(token, "google_onboarding")
    return {
        "email": claims["email"],
        "full_name": claims["full_name"],
        "preferred_role": claims.get("preferred_role", "brand"),
    }


@router.post(
    "/google/complete",
    response_model=UserResponse,
    summary="Complete Google OAuth account onboarding with Brand or Creator profile",
    responses={401: STANDARD_ERROR_RESPONSES[401], 409: STANDARD_ERROR_RESPONSES[409], 422: STANDARD_ERROR_RESPONSES[422]},
)
def google_onboarding_complete(
    payload: GoogleCompleteRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    claims = decode_purpose_token(payload.onboarding_token, "google_onboarding")
    email = str(claims["email"]).lower().strip()
    google_sub = str(claims["google_sub"])

    if db.query(User).filter((User.email == email) | (User.google_sub == google_sub)).first():
        fail(409, "An account with this Google email already exists. Please sign in.")

    user = create_user_with_profile(
        db,
        email=email,
        password_hash="",
        full_name=payload.full_name,
        role=payload.role,
        city=payload.city,
        state=payload.state,
        profile_data=payload.profile,
        auth_provider="google",
        google_sub=google_sub,
    )
    db.commit()
    db.refresh(user)
    set_session_cookie(response, user.id, user.generation)
    data = serialize_user(user)
    data["access_token"] = create_access_token(user.id, user.generation)
    return data
