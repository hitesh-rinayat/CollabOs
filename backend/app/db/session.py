from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from app.core.config import get_settings


def make_engine(database_url: str | None = None):
    url = database_url or get_settings().DATABASE_URL
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}

    if url.startswith("postgresql"):
        # Use psycopg2 driver
        url = url.replace("postgresql://", "postgresql+psycopg2://")
        eng = create_engine(
            url,
            connect_args=connect_args,
            future=True,
            pool_size=5,
            max_overflow=10,
            pool_pre_ping=True,
        )
    else:
        eng = create_engine(url, connect_args=connect_args, future=True)

    if eng.dialect.name == "sqlite":
        @event.listens_for(eng, "connect")
        def _fk_pragma(conn, _):
            conn.execute("PRAGMA foreign_keys=ON")
    return eng


engine = make_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db():
    with SessionLocal() as session:
        yield session
