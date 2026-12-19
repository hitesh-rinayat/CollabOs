from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from app.db.base import Base, TimestampMixin, utcnow


class User(Base, TimestampMixin):
    __tablename__ = "users"

    email = Column(String(254), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False, default="")
    full_name = Column(String(120), nullable=False)
    role = Column(String(20), index=True, nullable=False)  # brand | creator
    city = Column(String(100), nullable=False, default="")
    state = Column(String(100), nullable=False, default="")
    auth_provider = Column(String(30), default="local", nullable=False)  # local | google | hybrid
    google_sub = Column(String(255), unique=True, index=True, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    last_login_at = Column(DateTime(timezone=True), nullable=True)
    generation = Column(Integer, default=0, nullable=False)
    notification_prefs = Column(
        JSON,
        default=lambda: {"in_app_enabled": True, "deadline_reminders": True, "payment_reminders": True},
        nullable=False,
    )

    brand_profile = relationship("BrandProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    creator_profile = relationship("CreatorProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")


class PasswordResetOTP(Base, TimestampMixin):
    __tablename__ = "password_reset_otps"

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    email = Column(String(254), index=True, nullable=False)
    otp_hash = Column(String(255), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    attempts = Column(Integer, default=0, nullable=False)
    is_used = Column(Boolean, default=False, nullable=False)
    used_at = Column(DateTime(timezone=True), nullable=True)


class BrandProfile(Base, TimestampMixin):
    __tablename__ = "brand_profiles"

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    business_name = Column(String(150), nullable=False)
    category = Column(String(100), nullable=False, default="Food & Cafe")
    description = Column(Text, nullable=False, default="")
    location = Column(String(150), nullable=False, default="")
    website = Column(String(300), nullable=False, default="")
    social_url = Column(String(300), nullable=False, default="")
    contact_person = Column(String(120), nullable=False, default="")
    contact_phone = Column(String(30), nullable=False, default="")
    logo_url = Column(String(300), nullable=False, default="")
    cover_url = Column(String(300), nullable=False, default="")
    is_verified = Column(Boolean, default=False, nullable=False)

    user = relationship("User", back_populates="brand_profile")


class CreatorProfile(Base, TimestampMixin):
    __tablename__ = "creator_profiles"

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    display_name = Column(String(150), nullable=False)
    niche = Column(String(100), index=True, nullable=False, default="Food")
    secondary_niches = Column(JSON, default=list, nullable=False)
    city = Column(String(100), index=True, nullable=False, default="")
    state = Column(String(100), index=True, nullable=False, default="")
    instagram_url = Column(String(300), nullable=False, default="")
    youtube_url = Column(String(300), nullable=False, default="")
    followers = Column(Integer, default=0, nullable=False)
    avg_views = Column(Integer, default=0, nullable=False)
    engagement_rate = Column(Float, default=0.0, nullable=False)
    stats_source = Column(String(40), default="self_reported", nullable=False)
    languages = Column(JSON, default=list, nullable=False)
    collab_preferences = Column(Text, nullable=False, default="")
    audience_info = Column(JSON, default=dict, nullable=False)
    portfolio_links = Column(JSON, default=list, nullable=False)
    starting_budget = Column(Integer, nullable=True)
    bio = Column(Text, nullable=False, default="")
    avatar_url = Column(String(300), nullable=False, default="")
    is_verified = Column(Boolean, default=False, nullable=False)

    user = relationship("User", back_populates="creator_profile")


class Campaign(Base, TimestampMixin):
    __tablename__ = "campaigns"

    brand_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    title = Column(String(180), nullable=False)
    description = Column(Text, nullable=False, default="")
    industry = Column(String(100), nullable=False, default="Food & Cafe")
    objective = Column(String(150), nullable=False, default="Brand Awareness")
    product_service = Column(String(180), nullable=False, default="")
    target_audience = Column(String(200), nullable=False, default="")
    preferred_niche = Column(String(100), index=True, nullable=False, default="Food")
    city = Column(String(100), index=True, nullable=False, default="Nagpur")
    state = Column(String(100), nullable=False, default="Maharashtra")
    platform = Column(String(20), nullable=False, default="instagram")  # instagram | youtube | both
    min_followers = Column(Integer, default=0, nullable=False)
    max_followers = Column(Integer, nullable=True)
    language = Column(String(80), nullable=False, default="Hindi")
    min_engagement_rate = Column(Float, default=0.0, nullable=False)
    deliverables = Column(JSON, default=list, nullable=False)
    compensation_type = Column(String(30), nullable=False, default="fixed")
    budget_min = Column(Integer, default=0, nullable=False)
    budget_max = Column(Integer, default=0, nullable=False)
    product_details = Column(Text, nullable=False, default="")
    application_deadline = Column(DateTime(timezone=True), nullable=True)
    start_date = Column(DateTime(timezone=True), nullable=True)
    submission_deadline = Column(DateTime(timezone=True), nullable=True)
    publication_deadline = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(20), index=True, default="draft", nullable=False)  # draft | published | closed
    cover_image_key = Column(String(80), nullable=False, default="category.cafe")


class CampaignApplication(Base, TimestampMixin):
    __tablename__ = "campaign_applications"
    __table_args__ = (UniqueConstraint("campaign_id", "creator_id", name="uq_campaign_creator_app"),)

    campaign_id = Column(ForeignKey("campaigns.id", ondelete="CASCADE"), index=True, nullable=False)
    creator_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    status = Column(String(30), index=True, default="applied", nullable=False)
    proposed_price = Column(Integer, default=0, nullable=False)
    content_concept = Column(Text, nullable=False, default="")
    proposed_deliverables = Column(Text, nullable=False, default="")
    expected_timeline = Column(String(150), nullable=False, default="")
    portfolio_links = Column(JSON, default=list, nullable=False)
    rejection_reason = Column(Text, nullable=False, default="")


class Invitation(Base, TimestampMixin):
    __tablename__ = "invitations"

    campaign_id = Column(ForeignKey("campaigns.id", ondelete="CASCADE"), index=True, nullable=False)
    brand_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    creator_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    message = Column(Text, nullable=False, default="")
    offered_amount = Column(Integer, default=0, nullable=False)
    status = Column(String(20), index=True, default="pending", nullable=False)


class Proposal(Base, TimestampMixin):
    __tablename__ = "proposals"

    application_id = Column(ForeignKey("campaign_applications.id", ondelete="CASCADE"), index=True, nullable=False)
    author_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    author_role = Column(String(20), nullable=False)  # brand | creator
    amount = Column(Integer, nullable=False)
    terms = Column(Text, nullable=False, default="")
    message = Column(Text, nullable=False, default="")
    status = Column(String(20), default="proposed", nullable=False)  # proposed | countered | accepted | declined


class Collaboration(Base, TimestampMixin):
    __tablename__ = "collaborations"

    campaign_id = Column(ForeignKey("campaigns.id", ondelete="CASCADE"), index=True, nullable=False)
    brand_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    creator_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    application_id = Column(ForeignKey("campaign_applications.id", ondelete="CASCADE"), unique=True, nullable=False)
    status = Column(String(30), index=True, default="accepted", nullable=False)
    agreed_amount = Column(Integer, default=0, nullable=False)
    compensation_type = Column(String(30), nullable=False, default="fixed")
    product_details = Column(Text, nullable=False, default="")
    advance_amount = Column(Integer, default=0, nullable=False)
    deliverables_summary = Column(Text, nullable=False, default="")
    publication_url = Column(String(500), nullable=False, default="")
    published_at = Column(DateTime(timezone=True), nullable=True)
    completion_note = Column(Text, nullable=False, default="")
    started_at = Column(DateTime(timezone=True), default=utcnow, nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    revision = Column(Integer, default=1, nullable=False)

    __mapper_args__ = {"version_id_col": revision}


class Deliverable(Base, TimestampMixin):
    __tablename__ = "deliverables"

    collaboration_id = Column(ForeignKey("collaborations.id", ondelete="CASCADE"), index=True, nullable=False)
    type = Column(String(30), nullable=False, default="ig_reel")
    description = Column(Text, nullable=False, default="")
    quantity = Column(Integer, default=1, nullable=False)
    due_date = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(30), default="pending", nullable=False)


class ContentSubmission(Base, TimestampMixin):
    __tablename__ = "content_submissions"

    collaboration_id = Column(ForeignKey("collaborations.id", ondelete="CASCADE"), index=True, nullable=False)
    deliverable_id = Column(ForeignKey("deliverables.id", ondelete="SET NULL"), nullable=True)
    version = Column(Integer, default=1, nullable=False)
    content_url = Column(String(500), nullable=True)
    file_path = Column(String(500), nullable=True)
    file_name = Column(String(255), nullable=True)
    notes = Column(Text, nullable=False, default="")
    status = Column(String(30), default="submitted", nullable=False)
    submitted_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)


class Feedback(Base, TimestampMixin):
    __tablename__ = "feedback"

    submission_id = Column(ForeignKey("content_submissions.id", ondelete="CASCADE"), index=True, nullable=False)
    author_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    kind = Column(String(30), nullable=False)  # comment | revision_request | approval | rejection
    body = Column(Text, nullable=False, default="")
    rejection_reason = Column(Text, nullable=True)


class PaymentRecord(Base, TimestampMixin):
    __tablename__ = "payment_records"

    collaboration_id = Column(ForeignKey("collaborations.id", ondelete="CASCADE"), index=True, nullable=False)
    kind = Column(String(30), nullable=False, default="installment")  # advance | installment | final | adjustment
    amount = Column(Integer, nullable=False)
    due_date = Column(DateTime(timezone=True), nullable=True)
    paid_on = Column(DateTime(timezone=True), nullable=True)
    transaction_reference = Column(String(120), nullable=True)
    invoice_status = Column(String(30), default="not_issued", nullable=False)  # not_issued | issued | acknowledged
    note = Column(Text, nullable=True)
    recorded_by = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)


class CampaignMetric(Base, TimestampMixin):
    __tablename__ = "campaign_metrics"

    collaboration_id = Column(ForeignKey("collaborations.id", ondelete="CASCADE"), index=True, nullable=False)
    deliverable_id = Column(ForeignKey("deliverables.id", ondelete="SET NULL"), nullable=True)
    views = Column(Integer, default=0, nullable=False)
    reach = Column(Integer, default=0, nullable=False)
    likes = Column(Integer, default=0, nullable=False)
    comments = Column(Integer, default=0, nullable=False)
    shares = Column(Integer, default=0, nullable=False)
    saves = Column(Integer, default=0, nullable=False)
    source = Column(String(40), nullable=False, default="manual_creator_reported")
    recorded_by = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    recorded_on = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    note = Column(Text, nullable=True)


class Notification(Base, TimestampMixin):
    __tablename__ = "notifications"

    user_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    type = Column(String(50), nullable=False)
    title = Column(String(200), nullable=False)
    body = Column(Text, nullable=False, default="")
    link = Column(String(300), nullable=False, default="/")
    is_read = Column(Boolean, default=False, nullable=False)
    read_at = Column(DateTime(timezone=True), nullable=True)


class SavedCreator(Base, TimestampMixin):
    __tablename__ = "saved_creators"
    __table_args__ = (UniqueConstraint("brand_id", "creator_id", name="uq_saved_creator"),)

    brand_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    creator_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    note = Column(Text, nullable=True)


class SavedCampaign(Base, TimestampMixin):
    __tablename__ = "saved_campaigns"
    __table_args__ = (UniqueConstraint("creator_id", "campaign_id", name="uq_saved_campaign"),)

    creator_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    campaign_id = Column(ForeignKey("campaigns.id", ondelete="CASCADE"), index=True, nullable=False)


class ActivityLog(Base, TimestampMixin):
    __tablename__ = "activity_logs"

    actor_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    entity_type = Column(String(50), index=True, nullable=False)
    entity_id = Column(Integer, index=True, nullable=False)
    action = Column(String(80), nullable=False)
    from_status = Column(String(40), nullable=True)
    to_status = Column(String(40), nullable=True)
    metadata_json = Column("metadata", JSON, default=dict, nullable=False)
    timestamp = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Message(Base, TimestampMixin):
    __tablename__ = "messages"

    collaboration_id = Column(ForeignKey("collaborations.id", ondelete="CASCADE"), index=True, nullable=False)
    sender_id = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    body = Column(Text, nullable=False)


class ReferenceMaterial(Base, TimestampMixin):
    __tablename__ = "reference_materials"

    collaboration_id = Column(ForeignKey("collaborations.id", ondelete="CASCADE"), index=True, nullable=False)
    title = Column(String(180), nullable=False)
    url = Column(String(500), nullable=False)
    notes = Column(Text, nullable=True)
    added_by = Column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)


class CreatorNote(Base, TimestampMixin):
    __tablename__ = "creator_notes"

    creator_id = Column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    tool = Column(String(60), nullable=False)
    title = Column(String(180), nullable=False)
    content = Column(Text, nullable=False)
