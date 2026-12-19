import re
from typing import Any, Literal
from pydantic import Field, field_validator
from app.schemas.common import OutBase, StrictBase


def _validate_strong_password(v: str) -> str:
    if len(v) < 8 or not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
        raise ValueError("Use at least 8 characters with a letter and a number")
    return v


class NotificationPrefs(OutBase):
    in_app_enabled: bool = True
    deadline_reminders: bool = True
    payment_reminders: bool = True


class RegisterRequest(StrictBase):
    email: str = Field(max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    password: str = Field(min_length=8, max_length=128)
    role: Literal["brand", "creator"]
    full_name: str = Field(min_length=2, max_length=120)
    city: str = Field(min_length=1, max_length=100)
    state: str = Field(min_length=1, max_length=100)
    profile: dict[str, Any] = Field(default_factory=dict)

    @field_validator("password")
    @classmethod
    def check_password_strength(cls, v: str) -> str:
        return _validate_strong_password(v)


class LoginRequest(StrictBase):
    email: str = Field(max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    password: str = Field(min_length=1, max_length=128)


class ChangePasswordRequest(StrictBase):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def check_new_password(cls, v: str) -> str:
        return _validate_strong_password(v)


class ForgotPasswordRequest(StrictBase):
    email: str = Field(max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class VerifyOtpRequest(StrictBase):
    email: str = Field(max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    otp: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")


class VerifyOtpResponse(OutBase):
    ok: bool = True
    reset_token: str
    message: str


class ResetPasswordRequest(StrictBase):
    reset_token: str = Field(min_length=10)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def check_reset_password(cls, v: str) -> str:
        return _validate_strong_password(v)


class GoogleCompleteRequest(StrictBase):
    onboarding_token: str = Field(min_length=10)
    role: Literal["brand", "creator"]
    full_name: str = Field(min_length=2, max_length=120)
    city: str = Field(min_length=1, max_length=100)
    state: str = Field(min_length=1, max_length=100)
    profile: dict[str, Any] = Field(default_factory=dict)


class NotificationPrefsRequest(StrictBase):
    in_app_enabled: bool = True
    deadline_reminders: bool = True
    payment_reminders: bool = True


class NotificationPrefsResponse(OutBase):
    ok: bool = True
    notification_prefs: NotificationPrefs


class AuthProvidersResponse(OutBase):
    google_oauth_enabled: bool
    smtp_configured: bool


class UserResponse(OutBase):
    id: int
    email: str
    full_name: str
    role: Literal["brand", "creator"]
    city: str
    state: str
    auth_provider: str = "local"
    is_active: bool
    is_sample: bool
    notification_prefs: dict[str, Any]
    profile: dict[str, Any]
    created_at: str | None = None
    access_token: str | None = None
