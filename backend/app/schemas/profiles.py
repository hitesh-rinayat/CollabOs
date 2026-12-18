from typing import Any
from pydantic import Field, field_validator
from app.schemas.common import OutBase, StrictBase, validate_http_url


class MatchFactorBreakdown(OutBase):
    key: str
    label: str
    base_weight: float
    normalized_weight: float
    contribution: float
    status: str
    detail: str


class MatchResultOut(OutBase):
    score: int
    reasons: list[str]
    missing_requirements: list[str]
    concerns: list[str]
    breakdown: list[MatchFactorBreakdown]


class BrandProfileUpdate(StrictBase):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    city: str | None = Field(default=None, min_length=1, max_length=100)
    state: str | None = Field(default=None, min_length=1, max_length=100)
    business_name: str = Field(min_length=2, max_length=150)
    category: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=4000)
    location: str = Field(default="", max_length=150)
    website: str = Field(default="", max_length=300)
    social_url: str = Field(default="", max_length=300)
    contact_person: str = Field(default="", max_length=120)
    contact_phone: str = Field(default="", max_length=30)

    @field_validator("website", "social_url")
    @classmethod
    def valid_urls(cls, v: str) -> str:
        return validate_http_url(v)


class CreatorProfileUpdate(StrictBase):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    display_name: str = Field(min_length=2, max_length=150)
    niche: str = Field(min_length=2, max_length=100)
    secondary_niches: list[str] = Field(default_factory=list, max_length=8)
    city: str = Field(min_length=1, max_length=100)
    state: str = Field(min_length=1, max_length=100)
    instagram_url: str = Field(default="", max_length=300)
    youtube_url: str = Field(default="", max_length=300)
    followers: int = Field(ge=0, le=100_000_000)
    avg_views: int = Field(default=0, ge=0, le=100_000_000)
    engagement_rate: float = Field(default=0.0, ge=0.0, le=100.0)
    languages: list[str] = Field(default_factory=list, max_length=10)
    collab_preferences: str = Field(default="", max_length=2000)
    audience_info: dict[str, Any] = Field(default_factory=dict)
    portfolio_links: list[str] = Field(default_factory=list, max_length=12)
    starting_budget: int | None = Field(default=None, ge=0, le=10_000_000)
    bio: str = Field(default="", max_length=4000)

    @field_validator("instagram_url", "youtube_url")
    @classmethod
    def valid_social_urls(cls, v: str) -> str:
        return validate_http_url(v)

    @field_validator("portfolio_links")
    @classmethod
    def valid_portfolio_links(cls, links: list[str]) -> list[str]:
        return [validate_http_url(x) for x in links if x.strip()]


class BrandProfileOut(OutBase):
    id: int
    user_id: int
    business_name: str
    category: str
    description: str
    location: str
    website: str
    social_url: str
    cover_url: str
    is_verified: bool
    is_sample: bool
    contact_person: str | None = None
    contact_phone: str | None = None


class CreatorProfileOut(OutBase):
    id: int
    user_id: int
    display_name: str
    niche: str
    secondary_niches: list[str]
    city: str
    state: str
    instagram_url: str
    youtube_url: str
    followers: int
    avg_views: int
    engagement_rate: float
    stats_source: str
    languages: list[str]
    collab_preferences: str
    audience_info: dict[str, Any]
    portfolio_links: list[str]
    starting_budget: int | None = None
    bio: str
    avatar_url: str
    is_verified: bool
    is_sample: bool
    match: MatchResultOut | None = None
    note: str | None = None
    saved_id: int | None = None


class CreatorListResponse(OutBase):
    items: list[CreatorProfileOut]
    total: int
    page: int
    page_size: int
