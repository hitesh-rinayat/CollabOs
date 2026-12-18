from alembic import context
from app.db.base import Base
from app.db.session import engine
import app.models  # noqa: F401

with engine.begin() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
