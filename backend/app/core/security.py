import hashlib
import hmac
import secrets
import time
from collections import defaultdict, deque
from datetime import timedelta
from typing import Any
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Request, Response
from app.core.config import get_settings
from app.core.errors import fail
from app.db.base import utcnow

_ph = PasswordHasher()
_attempts: dict[tuple[str, str], deque[float]] = defaultdict(deque)


def hash_password(password: str) -> str:
    return _ph.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    if not password_hash or not password_hash.startswith("$argon2"):
        return False
    try:
        return _ph.verify(password_hash, password)
    except (VerificationError, InvalidHashError):
        return False


def generate_otp_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def hash_otp(email: str, otp_code: str) -> str:
    settings = get_settings()
    msg = f"{email.lower().strip()}:{otp_code.strip()}".encode("utf-8")
    return hmac.new(settings.SECRET_KEY.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def verify_otp_hash(email: str, otp_code: str, expected_hash: str) -> bool:
    actual = hash_otp(email, otp_code)
    return hmac.compare_digest(actual, expected_hash)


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


def create_purpose_token(purpose: str, claims: dict[str, Any], expires_minutes: int = 10) -> str:
    settings = get_settings()
    payload = {
        **claims,
        "purpose": purpose,
        "exp": utcnow() + timedelta(minutes=expires_minutes),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")


def decode_purpose_token(token: str, expected_purpose: str) -> dict[str, Any]:
    settings = get_settings()
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
    except jwt.PyJWTError:
        fail(401, "Verification token is invalid or has expired. Please start again.")
    if payload.get("purpose") != expected_purpose:
        fail(401, "Verification token purpose mismatch.")
    return payload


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
