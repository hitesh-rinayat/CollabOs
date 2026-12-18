import time
from collections import defaultdict, deque
from datetime import timedelta
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import Request, Response
from app.core.config import get_settings
from app.core.errors import fail
from app.db.base import utcnow

_ph = PasswordHasher()
_attempts: dict[tuple[str, str], deque[float]] = defaultdict(deque)


def hash_password(password: str) -> str:
    return _ph.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    try:
        return _ph.verify(password_hash, password)
    except VerificationError:
        return False


def create_access_token(user_id: int, generation: int) -> str:
    settings = get_settings()
    exp = utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode(
        {"sub": str(user_id), "v": generation, "exp": exp},
        settings.SECRET_KEY,
        algorithm="HS256",
    )


def decode_access_token(token: str) -> dict:
    settings = get_settings()
    return jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])


def set_session_cookie(response: Response, user_id: int, generation: int) -> None:
    settings = get_settings()
    token = create_access_token(user_id, generation)
    response.set_cookie(
        "session",
        token,
        httponly=True,
        samesite="lax",
        secure=settings.APP_ENV == "production",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie("session")


def rate_limit(request: Request, key: str, max_requests: int, window_seconds: int = 60) -> None:
    host = request.client.host if request.client else "unknown"
    bucket = _attempts[(host, key)]
    now = time.monotonic()
    while bucket and bucket[0] < now - window_seconds:
        bucket.popleft()
    if len(bucket) >= max_requests:
        fail(429, "Too many attempts. Please wait a minute and try again.")
    bucket.append(now)
