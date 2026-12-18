from pydantic import Field, field_validator
from app.schemas.campaigns import CampaignOut
from app.schemas.common import OutBase, StrictBase, validate_http_url
from app.schemas.profiles import CreatorProfileOut, MatchResultOut


class ApplyCampaignRequest(StrictBase):
    proposed_price: int = Field(ge=0, le=100_000_000)
    content_concept: str = Field(min_length=10, max_length=3000)
    proposed_deliverables: str = Field(min_length=3, max_length=1000)
    expected_timeline: str = Field(min_length=2, max_length=150)
    portfolio_links: list[str] = Field(default_factory=list, max_length=10)

    @field_validator("portfolio_links")
    @classmethod
    def check_links(cls, links: list[str]) -> list[str]:
        return [validate_http_url(x) for x in links if x.strip()]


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


class ApplicationOut(OutBase):
    id: int
    campaign_id: int
    creator_id: int
    status: str
    proposed_price: int
    content_concept: str
    proposed_deliverables: str
    expected_timeline: str
    portfolio_links: list[str]
    rejection_reason: str
    is_sample: bool
    created_at: str | None = None
    campaign: CampaignOut | None = None
    creator: CreatorProfileOut | None = None
    collaboration_id: int | None = None
    match: MatchResultOut | None = None


class ApplicationListResponse(OutBase):
    items: list[ApplicationOut]
    total: int


class AcceptApplicationResponse(OutBase):
    application: ApplicationOut
    collaboration: dict


class ProposalOut(OutBase):
    id: int
    application_id: int
    author_id: int
    author_role: str
    amount: int
    terms: str
    message: str
    status: str
    created_at: str | None = None


class ProposalListResponse(OutBase):
    items: list[ProposalOut]


class ProposalActionResponse(OutBase):
    ok: bool = True
    status: str
    amount: int | None = None
    terms: str | None = None


class InvitationOut(OutBase):
    id: int
    campaign_id: int
    creator_id: int | None = None
    campaign_title: str | None = None
    brand_name: str | None = None
    city: str | None = None
    message: str
    offered_amount: int
    status: str
    is_sample: bool | None = None
    created_at: str | None = None


class InvitationListResponse(OutBase):
    items: list[InvitationOut]
    total: int


class InvitationAcceptResponse(OutBase):
    ok: bool = True
    status: str
    campaign_id: int


class ShortlistMutationResponse(OutBase):
    ok: bool = True
    creator_id: int


class SavedCampaignMutationResponse(OutBase):
    ok: bool = True
    campaign_id: int
