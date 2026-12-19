from datetime import datetime
from typing import Any, Literal
from pydantic import Field, field_validator, model_validator
from app.schemas.campaigns import CampaignOut
from app.schemas.common import OutBase, StrictBase, validate_http_url
from app.schemas.profiles import BrandProfileOut, CreatorProfileOut


class TransitionRequest(StrictBase):
    to_status: str = Field(min_length=2, max_length=40)
    note: str = Field(default="", max_length=2000)
    publication_url: str = Field(default="", max_length=500)
    completion_note: str = Field(default="", max_length=2000)

    @field_validator("publication_url")
    @classmethod
    def valid_pub_url(cls, v: str) -> str:
        return validate_http_url(v)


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
        return validate_http_url(v)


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
        return validate_http_url(v)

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
        return validate_http_url(v)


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


# --- Response Models ---
class PaymentSummaryOut(OutBase):
    agreed_amount: int
    advance_amount: int
    paid_amount: int
    outstanding_balance: int
    status: str
    records_count: int
    disclaimer: str


class CollaborationOut(OutBase):
    id: int
    campaign_id: int
    brand_id: int
    creator_id: int
    application_id: int
    status: str
    agreed_amount: int
    compensation_type: str
    product_details: str
    advance_amount: int
    deliverables_summary: str
    publication_url: str
    published_at: str | None = None
    completion_note: str
    started_at: str | None = None
    completed_at: str | None = None
    is_sample: bool
    created_at: str | None = None
    campaign: CampaignOut | None = None
    brand: BrandProfileOut | None = None
    creator: CreatorProfileOut | None = None
    payment_summary: PaymentSummaryOut


class CollaborationListResponse(OutBase):
    items: list[CollaborationOut]
    total: int


class CollaborationTransitionResponse(OutBase):
    collaboration: CollaborationOut
    warnings: list[str]


class ActivityLogOut(OutBase):
    id: int
    actor_id: int
    actor_name: str
    actor_role: str
    action: str
    from_status: str | None = None
    to_status: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)
    timestamp: str | None = None


class ActivityListResponse(OutBase):
    items: list[ActivityLogOut]


class DeliverableOut(OutBase):
    id: int
    collaboration_id: int
    type: str
    description: str
    quantity: int
    due_date: str | None = None
    status: str


class DeliverableListResponse(OutBase):
    items: list[DeliverableOut]


class ReferenceOut(OutBase):
    id: int
    collaboration_id: int
    title: str
    url: str
    notes: str | None = None
    created_at: str | None = None


class ReferenceListResponse(OutBase):
    items: list[ReferenceOut]


class FeedbackOut(OutBase):
    id: int
    author_id: int
    author_name: str
    author_role: str
    kind: str
    body: str
    rejection_reason: str | None = None
    created_at: str | None = None


class SubmissionOut(OutBase):
    id: int
    collaboration_id: int
    deliverable_id: int | None = None
    version: int
    content_url: str | None = None
    has_file: bool
    file_name: str | None = None
    notes: str
    status: str
    submitted_at: str | None = None
    reviewed_at: str | None = None
    feedback: list[FeedbackOut]


class SubmissionListResponse(OutBase):
    items: list[SubmissionOut]


class SubmissionCreatedResponse(OutBase):
    id: int
    version: int
    status: str
    collaboration_status: str


class SubmissionReviewResponse(OutBase):
    ok: bool = True
    submission_status: str
    collaboration_status: str


class SubmissionCommentResponse(OutBase):
    id: int
    body: str
    kind: str


class PaymentRecordOut(OutBase):
    id: int
    collaboration_id: int
    kind: str
    amount: int
    due_date: str | None = None
    paid_on: str | None = None
    transaction_reference: str | None = None
    invoice_status: str
    note: str | None = None
    recorded_by: int


class PaymentListResponse(OutBase):
    summary: PaymentSummaryOut
    items: list[PaymentRecordOut]


class PaymentMutationResponse(OutBase):
    id: int | None = None
    ok: bool = True
    summary: PaymentSummaryOut


class PaymentOverviewItem(PaymentSummaryOut):
    collaboration_id: int
    campaign_title: str
    status: str
    is_sample: bool


class PaymentTotalsOut(OutBase):
    agreed: int
    paid: int
    outstanding: int


class PaymentOverviewResponse(OutBase):
    totals: PaymentTotalsOut
    disclaimer: str
    items: list[PaymentOverviewItem]


class MetricOut(OutBase):
    id: int
    collaboration_id: int
    deliverable_id: int | None = None
    views: int
    reach: int
    likes: int
    comments: int
    shares: int
    saves: int
    engagement_rate: float
    source: str
    recorded_on: str | None = None
    note: str | None = None
    is_sample: bool


class MetricListResponse(OutBase):
    items: list[MetricOut]
    disclaimer: str


class MetricCreatedResponse(OutBase):
    id: int
    source: str
    engagement_rate: float


class MessageOut(OutBase):
    id: int
    collaboration_id: int
    sender_id: int
    sender_name: str
    sender_role: str
    body: str
    created_at: str | None = None


class MessageListResponse(OutBase):
    items: list[MessageOut]
