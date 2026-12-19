"""Add Google OAuth fields to users and password_reset_otps table."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect
from app.models.entities import PasswordResetOTP

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    insp = inspect(bind)
    user_cols = {c["name"] for c in insp.get_columns("users")}

    if "auth_provider" not in user_cols:
        op.add_column("users", sa.Column("auth_provider", sa.String(length=30), nullable=False, server_default="local"))
    if "google_sub" not in user_cols:
        op.add_column("users", sa.Column("google_sub", sa.String(length=255), nullable=True))
        op.create_index("ix_users_google_sub", "users", ["google_sub"], unique=True)

    existing_tables = set(insp.get_table_names())
    if "password_reset_otps" not in existing_tables:
        PasswordResetOTP.__table__.create(bind=bind)


def downgrade():
    bind = op.get_bind()
    insp = inspect(bind)
    if "password_reset_otps" in insp.get_table_names():
        op.drop_table("password_reset_otps")
    user_cols = {c["name"] for c in insp.get_columns("users")}
    if "google_sub" in user_cols:
        op.drop_index("ix_users_google_sub", table_name="users")
        op.drop_column("users", "google_sub")
    if "auth_provider" in user_cols:
        op.drop_column("users", "auth_provider")
