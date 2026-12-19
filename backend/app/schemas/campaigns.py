from datetime import datetime
from typing import Literal
from pydantic import Field, model_validator
from app.schemas.common import OutBase, StrictBase
from app.schemas.profiles import CreatorProfileOut, MatchResultOut


class DeliverableInput(StrictBase):
    type: Literal["ig_reel", "ig_story", "ig_post", "yt_short", "yt_video", "other"]
    quantity: int = Field(ge=1, le=50)
    description: str = Field(default="", max_length=500)


class DeliverableSpecOut(OutBase):
    type: str
    quantity: int
    description: str = ""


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


class CampaignOut(OutBase):
    id: int
    brand_id: int
    brand_name: str
    brand_category: str
    brand_location: str
    brand_description: str | None = None
    brand_website: str | None = None
    title: str
    description: str
    industry: str
    objective: str
    product_service: str
    target_audience: str
    preferred_niche: str
    city: str
    state: str
    platform: str
    min_followers: int
    max_followers: int | None = None
    language: str
    min_engagement_rate: float
    deliverables: list[DeliverableSpecOut]
    compensation_type: str
    budget_min: int
    budget_max: int
    product_details: str
    application_deadline: str | None = None
    start_date: str | None = None
    submission_deadline: str | None = None
    publication_deadline: str | None = None
    status: str
    cover_image_key: str
    is_sample: bool
    created_at: str | None = None
    applications_count: int | None = None
    collaborations_count: int | None = None
    application_status: str | None = None
    application_id: int | None = None
    match: MatchResultOut | None = None


class CampaignListResponse(OutBase):
    items: list[CampaignOut]
    total: int
    page: int | None = None
    page_size: int | None = None


class CampaignMatchesResponse(OutBase):
    items: list[CreatorProfileOut]
    total: int
