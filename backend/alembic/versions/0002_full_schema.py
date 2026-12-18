"""Full CollabOS AI relational schema."""
from alembic import op
from sqlalchemy import inspect
from app.db.base import Base
import app.models  # noqa: F401

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    insp = inspect(bind)
    existing = set(insp.get_table_names())
    # If upgrading from the minimal 0001 placeholder schema, replace old stub tables cleanly
    if "workspace_entries" in existing or ("users" in existing and "brand_profiles" not in existing):
        for tbl in [
            "workspace_entries",
            "saved",
            "notifications",
            "collaborations",
            "invitations",
            "campaign_applications",
            "campaigns",
            "users",
        ]:
            if tbl in existing:
                op.drop_table(tbl)
    Base.metadata.create_all(bind)


def downgrade():
    Base.metadata.drop_all(op.get_bind())
