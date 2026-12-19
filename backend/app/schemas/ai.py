from typing import Any, Literal
from pydantic import Field
from app.schemas.common import OutBase, StrictBase
from app.schemas.profiles import MatchResultOut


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


class AIStatusResponse(OutBase):
    mode: str
    provider: str
    banner: str


class AICampaignBriefResponse(OutBase):
    mode: str
    provider: str
    brief: dict[str, Any]


class AIMatchCreatorItem(OutBase):
    creator_user_id: int
    profile_id: int
    display_name: str
    niche: str
    city: str
    state: str
    followers: int
    avg_views: int
    engagement_rate: float
    starting_budget: int | None = None
    avatar_url: str
    is_sample: bool
    stats_source: str
    match: MatchResultOut


class AIMatchCreatorsResponse(OutBase):
    mode: str
    provider: str
    parsed_filters: dict[str, Any]
    matches: list[AIMatchCreatorItem]
    message: str


class AICreatorStudioResponse(OutBase):
    mode: str
    provider: str
    tool: str
    language: str
    items: list[str]
    disclaimer: str


class CreatorNoteOut(OutBase):
    id: int
    tool: str
    title: str
    content: str
    created_at: str | None = None


class CreatorNoteListResponse(OutBase):
    items: list[CreatorNoteOut]


class AIInsightsResponse(OutBase):
    mode: str
    provider: str
    insights: list[str]
    narrative: str
    source_note: str


class AIAssistantResponse(OutBase):
    mode: str
    provider: str
    reply: str
    facts_used: str


class AIVideoAnalyzeResponse(OutBase):
    mode: str
    analysis_type: str
    video_analysis_available: bool
    ffmpeg_installed: bool
    message: str
    report: dict[str, Any] | None = None
