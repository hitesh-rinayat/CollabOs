import os
import secrets
from functools import lru_cache
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")


class Settings:
    def __init__(self) -> None:
        self.APP_ENV: str = os.getenv("APP_ENV", "development")
        self.DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/collabos")
        secret_key = os.getenv("SECRET_KEY", "").strip()
        if self.APP_ENV == "production" and (
            len(secret_key) < 32
            or secret_key in {"change-me", "your-secret-key-here-generate-with-openssl-rand-hex-32"}
        ):
            raise RuntimeError("A unique production SECRET_KEY of at least 32 characters is required.")
        self.SECRET_KEY: str = secret_key or secrets.token_urlsafe(48)
        self.ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
        raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
        self.CORS_ORIGINS: list[str] = [o.strip() for o in raw_origins.split(",") if o.strip()]
        self.ENABLE_DEMO_ACCOUNTS: bool = os.getenv("ENABLE_DEMO_ACCOUNTS", "true").lower() == "true"
        self.AI_PROVIDER: str = os.getenv("AI_PROVIDER", "none").lower().strip()
        self.GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
        self.ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "").strip()
        self.OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "").strip()
        self.AI_MODEL: str = os.getenv("AI_MODEL", "gemini-1.5-flash").strip()
        self.MAX_UPLOAD_MB: int = int(os.getenv("MAX_UPLOAD_MB", "50"))
        upload_dir = Path(os.getenv("UPLOAD_DIR", "./uploads"))
        if not upload_dir.is_absolute():
            upload_dir = (BASE_DIR / upload_dir).resolve()
        self.UPLOAD_DIR: Path = upload_dir


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
