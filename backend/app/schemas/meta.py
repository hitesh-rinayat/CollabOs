from app.schemas.ai import AIStatusResponse
from app.schemas.common import OutBase


class NotificationOut(OutBase):
    id: int
    type: str
    title: str
    body: str
    link: str
    is_read: bool
    read_at: str | None = None
    created_at: str | None = None


class NotificationListResponse(OutBase):
    unread_count: int
    items: list[NotificationOut]


class UnreadCountResponse(OutBase):
    unread_count: int


class CityMeta(OutBase):
    city: str
    state: str


class OptionMeta(OutBase):
    value: str
    label: str


class MetaCategoriesResponse(OutBase):
    niches: list[str]
    industries: list[str]
    languages: list[str]
    cities: list[CityMeta]
    deliverable_types: list[OptionMeta]
    compensation_types: list[OptionMeta]


class HealthResponse(OutBase):
    status: str
    demo_accounts: bool
    google_oauth_enabled: bool = False
    smtp_configured: bool = False
    ai: AIStatusResponse
