from alembic import context
from app.db.base import Base,engine
with engine.begin() as c:
    context.configure(connection=c,target_metadata=Base.metadata)
    with context.begin_transaction(): context.run_migrations()