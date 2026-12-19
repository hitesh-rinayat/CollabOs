from typing import Any
from app.schemas.campaigns import CampaignOut
from app.schemas.common import OutBase


class TimeSeriesPoint(OutBase):
    date: str
    views: int
    engagement: int
    reach: int


class MixItem(OutBase):
    name: str
    value: int


class BrandCampaignComparisonRow(OutBase):
    campaign_id: int
    title: str
    status: str
    collaborations: int
    views: int
    engagement: int
    engagement_rate: float
    spend: int
    has_data: bool
    is_sample: bool


class BrandAnalyticsSummary(OutBase):
    total_expenditure: int
    creators_collaborated: int
    active_collaborations: int
    completed_collaborations: int
    total_views: int
    total_reach: int
    total_engagement: int
    avg_engagement_rate: float
    cost_per_engagement: float | None = None


class BrandAnalyticsResponse(OutBase):
    summary: BrandAnalyticsSummary
    time_series: list[TimeSeriesPoint]
    campaign_comparison: list[BrandCampaignComparisonRow]
    status_mix: list[MixItem]
    compensation_mix: list[MixItem]
    source_labels: list[str]
    has_sample: bool
    disclaimer: str
    engagement_formula: str


class CreatorCampaignComparisonRow(OutBase):
    collaboration_id: int
    campaign_id: int
    title: str
    brand_name: str
    status: str
    views: int
    engagement: int
    engagement_rate: float
    earned: int
    has_data: bool
    is_sample: bool


class CreatorAnalyticsSummary(OutBase):
    total_collaborations: int
    completed_collaborations: int
    total_earnings: int
    pending_payments: int
    total_views: int
    total_reach: int
    total_likes: int
    total_comments: int
    total_shares: int
    total_saves: int
    total_engagement: int
    avg_engagement_rate: float


class CreatorAnalyticsResponse(OutBase):
    summary: CreatorAnalyticsSummary
    time_series: list[TimeSeriesPoint]
    campaign_comparison: list[CreatorCampaignComparisonRow]
    status_mix: list[MixItem]
    source_labels: list[str]
    has_sample: bool
    disclaimer: str
    engagement_formula: str


class DashboardActivityItem(OutBase):
    id: int
    action: str
    entity_type: str
    entity_id: int
    from_status: str | None = None
    to_status: str | None = None
    timestamp: str | None = None


class BrandDashboardKpis(OutBase):
    active_campaigns: int
    total_applications: int
    shortlisted_creators: int
    active_collaborations: int
    pending_approvals: int
    completed_collaborations: int
    total_campaign_spend: int


class BrandDashboardResponse(OutBase):
    kpis: BrandDashboardKpis
    performance: BrandAnalyticsSummary
    campaign_performance: list[BrandCampaignComparisonRow]
    recent_activity: list[DashboardActivityItem]


class CreatorDashboardKpis(OutBase):
    active_collaborations: int
    pending_applications: int
    new_invitations: int
    upcoming_deadlines: int
    total_earnings: int
    pending_payments: int


class CreatorDashboardResponse(OutBase):
    kpis: CreatorDashboardKpis
    recommended_campaigns: list[CampaignOut]
    recent_activity: list[DashboardActivityItem]
