import re
from typing import Any, Literal
from pydantic import Field, field_validator
from app.schemas.common import OutBase, StrictBase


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
        if len(v) < 8 or not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            raise ValueError("Use at least 8 characters with a letter and a number")
        return v


class LoginRequest(StrictBase):
    email: str = Field(max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    password: str = Field(min_length=1, max_length=128)


class ChangePasswordRequest(StrictBase):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def check_new_password(cls, v: str) -> str:
        if len(v) < 8 or not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            raise ValueError("Use at least 8 characters with a letter and a number")
        return v


class NotificationPrefsRequest(StrictBase):
    in_app_enabled: bool = True
    deadline_reminders: bool = True
    payment_reminders: bool = True


class NotificationPrefsResponse(OutBase):
    ok: bool = True
    notification_prefs: NotificationPrefs


class UserResponse(OutBase):
    id: int
    email: str
    full_name: str
    role: Literal["brand", "creator"]
    city: str
    state: str
    is_active: bool
    is_sample: bool
    notification_prefs: dict[str, Any]
    profile: dict[str, Any]
    created_at: str | None = None
    access_token: str | None = None
