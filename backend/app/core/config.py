import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")


class Settings:
    def __init__(self) -> None:
        self.APP_ENV: str = os.getenv("APP_ENV", "development")
        self.DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/collabos")
        self.SECRET_KEY: str = os.getenv("SECRET_KEY") or secrets.token_urlsafe(48)
        self.ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "720"))
        raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
        self.CORS_ORIGINS: list[str] = [o.strip() for o in raw_origins.split(",") if o.strip()]
        self.ENABLE_DEMO_ACCOUNTS: bool = os.getenv("ENABLE_DEMO_ACCOUNTS", "true").lower() == "true"

        # AI Providers
        self.AI_PROVIDER: str = os.getenv("AI_PROVIDER", "none").lower().strip()
        self.GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
        self.ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "").strip()
        self.OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "").strip()
        self.AI_MODEL: str = os.getenv("AI_MODEL", "gemini-1.5-flash").strip()

        # Gmail SMTP (for Forgot Password OTP verification)
        self.SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
        self.SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
        self.SMTP_USER: str = os.getenv("SMTP_USER", "").strip()
        self.SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "").strip()
        self.SMTP_FROM_EMAIL: str = os.getenv("SMTP_FROM_EMAIL", "").strip() or self.SMTP_USER
        self.SMTP_FROM_NAME: str = os.getenv("SMTP_FROM_NAME", "CollabOS AI").strip()
        self.SMTP_USE_TLS: bool = os.getenv("SMTP_USE_TLS", "true").lower() == "true"

        # Google OAuth 2.0
        self.GOOGLE_CLIENT_ID: str = os.getenv("GOOGLE_CLIENT_ID", "").strip()
        self.GOOGLE_CLIENT_SECRET: str = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
        self.GOOGLE_REDIRECT_URI: str = os.getenv(
            "GOOGLE_REDIRECT_URI", "http://localhost:8000/api/auth/google/callback"
        ).strip()
        self.FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173").strip().rstrip("/")

        # Uploads
        self.MAX_UPLOAD_MB: int = int(os.getenv("MAX_UPLOAD_MB", "50"))
        upload_dir = Path(os.getenv("UPLOAD_DIR", "./uploads"))
        if not upload_dir.is_absolute():
            upload_dir = (BASE_DIR / upload_dir).resolve()
        self.UPLOAD_DIR: Path = upload_dir

    @property
    def smtp_configured(self) -> bool:
        return bool(self.SMTP_HOST and self.SMTP_USER and self.SMTP_PASSWORD)

    @property
    def google_oauth_configured(self) -> bool:
        return bool(self.GOOGLE_CLIENT_ID and self.GOOGLE_CLIENT_SECRET and self.GOOGLE_REDIRECT_URI)


def get_settings() -> Settings:
    return Settings()
