import re
from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class StrictBase(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, allow_inf_nan=False)


def _validate_http_url(val: str) -> str:
    if not val:
        return ""
    if not re.match(r"^https?://[^\s/$.?#].[^\s]*$", val, re.IGNORECASE):
        raise ValueError("URL must start with http:// or https://")
    return val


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
        return _validate_http_url(v)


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
        return _validate_http_url(v)

    @field_validator("portfolio_links")
    @classmethod
    def valid_portfolio_links(cls, links: list[str]) -> list[str]:
        return [_validate_http_url(x) for x in links if x.strip()]


class DeliverableInput(StrictBase):
    type: Literal["ig_reel", "ig_story", "ig_post", "yt_short", "yt_video", "other"]
    quantity: int = Field(ge=1, le=50)
    description: str = Field(default="", max_length=500)


class CampaignCreateUpdate(StrictBase):
    title: str = Field(min_length=4, max_length=180)
    description: str = Field(min_length=10, max_length=5000)
    industry: str = Field(min_length=2, max_length=100)
    objective: str = Field(default="Brand Awareness", max_length=150)
    product_service: str = Field(default="", max_length=180)
    target_audience: str = Field(default="", max_length=250)
    preferred_niche: str = Field(min_length=2, max_length=100)
    city: str = Field(min_length=1, max_length=100)
    state: str = Field(default="Maharashtra", max_length=100)
    platform: Literal["instagram", "youtube", "both"] = "instagram"
    min_followers: int = Field(default=0, ge=0, le=100_000_000)
    max_followers: int | None = Field(default=None, ge=0, le=100_000_000)
    language: str = Field(default="Hindi", max_length=80)
    min_engagement_rate: float = Field(default=0.0, ge=0.0, le=100.0)
    deliverables: list[DeliverableInput] = Field(min_length=1, max_length=20)
    compensation_type: Literal["fixed", "range", "product", "paid_plus_product", "negotiable"] = "fixed"
    budget_min: int = Field(default=0, ge=0, le=100_000_000)
    budget_max: int = Field(default=0, ge=0, le=100_000_000)
    product_details: str = Field(default="", max_length=2000)
    application_deadline: datetime | None = None
    start_date: datetime | None = None
    submission_deadline: datetime | None = None
    publication_deadline: datetime | None = None
    cover_image_key: str | None = Field(default=None, max_length=80)
    publish_now: bool = False

    @model_validator(mode="after")
    def validate_ranges_and_dates(self):
        if self.max_followers is not None and self.max_followers > 0 and self.max_followers < self.min_followers:
            raise ValueError("max_followers must be greater than or equal to min_followers")
        if self.budget_max > 0 and self.budget_max < self.budget_min:
            raise ValueError("budget_max must be greater than or equal to budget_min")
        ordered = [
            ("application_deadline", self.application_deadline),
            ("start_date", self.start_date),
            ("submission_deadline", self.submission_deadline),
            ("publication_deadline", self.publication_deadline),
        ]
        prev_name, prev_dt = None, None
        for name, dt in ordered:
            if dt is not None:
                if prev_dt is not None and dt < prev_dt:
                    raise ValueError(f"{name} must be on or after {prev_name}")
                prev_name, prev_dt = name, dt
        return self


class ApplyCampaignRequest(StrictBase):
    proposed_price: int = Field(ge=0, le=100_000_000)
    content_concept: str = Field(min_length=10, max_length=3000)
    proposed_deliverables: str = Field(min_length=3, max_length=1000)
    expected_timeline: str = Field(min_length=2, max_length=150)
    portfolio_links: list[str] = Field(default_factory=list, max_length=10)

    @field_validator("portfolio_links")
    @classmethod
    def check_links(cls, links: list[str]) -> list[str]:
        return [_validate_http_url(x) for x in links if x.strip()]


class RejectApplicationRequest(StrictBase):
    reason: str = Field(min_length=5, max_length=1000)


class AcceptApplicationRequest(StrictBase):
    agreed_amount: int | None = Field(default=None, ge=0, le=100_000_000)
    deliverables_summary: str | None = Field(default=None, max_length=2000)
    advance_amount: int = Field(default=0, ge=0, le=100_000_000)


class ProposalCreateRequest(StrictBase):
    amount: int = Field(ge=0, le=100_000_000)
    terms: str = Field(min_length=3, max_length=2000)
    message: str = Field(min_length=2, max_length=2000)


class InvitationCreateRequest(StrictBase):
    campaign_id: int
    creator_id: int
    message: str = Field(min_length=5, max_length=2000)
    offered_amount: int = Field(ge=0, le=100_000_000)


class ShortlistRequest(StrictBase):
    creator_id: int
    note: str = Field(default="", max_length=1000)


class SavedCampaignRequest(StrictBase):
    campaign_id: int


class TransitionRequest(StrictBase):
    to_status: str = Field(min_length=2, max_length=40)
    note: str = Field(default="", max_length=2000)
    publication_url: str = Field(default="", max_length=500)
    completion_note: str = Field(default="", max_length=2000)

    @field_validator("publication_url")
    @classmethod
    def valid_pub_url(cls, v: str) -> str:
        return _validate_http_url(v)


class DeliverableCreateUpdate(StrictBase):
    type: Literal["ig_reel", "ig_story", "ig_post", "yt_short", "yt_video", "other"] = "ig_reel"
    description: str = Field(min_length=2, max_length=500)
    quantity: int = Field(default=1, ge=1, le=50)
    due_date: datetime | None = None
    status: Literal["pending", "in_progress", "submitted", "approved"] = "pending"


class ReferenceCreateRequest(StrictBase):
    title: str = Field(min_length=2, max_length=180)
    url: str = Field(min_length=8, max_length=500)
    notes: str = Field(default="", max_length=1500)

    @field_validator("url")
    @classmethod
    def valid_ref_url(cls, v: str) -> str:
        return _validate_http_url(v)


class SubmissionCreateRequest(StrictBase):
    deliverable_id: int | None = None
    content_url: str = Field(default="", max_length=500)
    file_name: str | None = Field(default=None, max_length=255)
    mime_type: str | None = Field(default=None, max_length=120)
    file_base64: str | None = None
    notes: str = Field(default="", max_length=2000)

    @field_validator("content_url")
    @classmethod
    def valid_content_url(cls, v: str) -> str:
        return _validate_http_url(v)

    @model_validator(mode="after")
    def require_url_or_file(self):
        if not self.content_url and not self.file_base64:
            raise ValueError("Provide either a content URL or upload a deliverable file.")
        return self


class SubmissionReviewRequest(StrictBase):
    feedback: str = Field(default="", max_length=2000)
    reason: str = Field(default="", max_length=2000)


class SubmissionCommentRequest(StrictBase):
    body: str = Field(min_length=1, max_length=2000)


class PublishRecordRequest(StrictBase):
    publication_url: str = Field(min_length=8, max_length=500)
    note: str = Field(default="", max_length=1000)

    @field_validator("publication_url")
    @classmethod
    def valid_url(cls, v: str) -> str:
        return _validate_http_url(v)


class PaymentCreateRequest(StrictBase):
    kind: Literal["advance", "installment", "final", "adjustment"] = "installment"
    amount: int = Field(gt=0, le=100_000_000)
    due_date: datetime | None = None
    paid_on: datetime | None = None
    transaction_reference: str = Field(default="", max_length=120)
    invoice_status: Literal["not_issued", "issued", "acknowledged"] = "not_issued"
    note: str = Field(default="", max_length=1000)


class PaymentUpdateRequest(StrictBase):
    paid_on: datetime | None = None
    transaction_reference: str | None = Field(default=None, max_length=120)
    invoice_status: Literal["not_issued", "issued", "acknowledged"] | None = None
    note: str | None = Field(default=None, max_length=1000)


class MetricCreateUpdateRequest(StrictBase):
    deliverable_id: int | None = None
    views: int = Field(ge=0, le=1_000_000_000)
    reach: int = Field(default=0, ge=0, le=1_000_000_000)
    likes: int = Field(default=0, ge=0, le=1_000_000_000)
    comments: int = Field(default=0, ge=0, le=1_000_000_000)
    shares: int = Field(default=0, ge=0, le=1_000_000_000)
    saves: int = Field(default=0, ge=0, le=1_000_000_000)
    recorded_on: datetime | None = None
    note: str = Field(default="", max_length=1000)


class MessageCreateRequest(StrictBase):
    body: str = Field(min_length=1, max_length=3000)


class AICampaignBriefRequest(StrictBase):
    category: str = Field(default="Food & Cafe", max_length=100)
    objective: str = Field(default="Brand Awareness", max_length=150)
    target_audience: str = Field(default="", max_length=300)
    budget: int = Field(default=6000, ge=0, le=100_000_000)
    city: str = Field(default="Nagpur", max_length=100)
    preferred_deliverables: list[str] = Field(default_factory=lambda: ["ig_reel", "ig_story"])
    notes: str = Field(default="", max_length=2000)


class AIMatchCreatorsRequest(StrictBase):
    query: str = Field(min_length=3, max_length=500)
    campaign_id: int | None = None


class AICreatorStudioRequest(StrictBase):
    tool: Literal["hook", "caption", "hashtags", "script", "cta", "ideas", "repurpose", "pitch"]
    platform: str = Field(default="Instagram Reels", max_length=80)
    niche: str = Field(default="Food", max_length=80)
    tone: str = Field(default="Warm & Authentic", max_length=80)
    language: Literal["English", "Hindi", "Hinglish"] = "English"
    target_audience: str = Field(default="Local city audience", max_length=200)
    topic: str = Field(min_length=2, max_length=500)


class CreatorNoteCreateRequest(StrictBase):
    tool: str = Field(max_length=60)
    title: str = Field(min_length=2, max_length=180)
    content: str = Field(min_length=2, max_length=5000)


class AIAssistantRequest(StrictBase):
    message: str = Field(min_length=2, max_length=1000)


class AIVideoAnalyzeRequest(StrictBase):
    file_name: str = Field(default="", max_length=255)
    file_size_bytes: int = Field(default=0, ge=0)
    mime_type: str = Field(default="", max_length=120)
    platform: str = Field(default="Instagram Reels", max_length=80)
    niche: str = Field(default="Food", max_length=80)
    script: str = Field(default="", max_length=5000)
    description: str = Field(default="", max_length=3000)


class SendRequestRequest(StrictBase):
    url: str = Field(min_length=8, max_length=2000)
    method: Literal["GET", "POST", "PUT", "DELETE", "PATCH"] = "GET"
    headers: dict[str, str] = Field(default_factory=dict)
    params: dict[str, str] = Field(default_factory=dict)
    body: dict[str, Any] = Field(default_factory=dict)
