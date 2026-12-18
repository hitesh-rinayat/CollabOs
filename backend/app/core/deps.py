import jwt
from fastapi import Depends, Request
from sqlalchemy.orm import Session
from app.core.errors import fail
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.entities import User


def _extract_token(request: Request) -> str | None:
    cookie_token = request.cookies.get("session")
    if cookie_token:
        return cookie_token
    auth_header = request.headers.get("Authorization", "")
    if auth_header.lower().startswith("bearer "):
        return auth_header[7:].strip()
    return None


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    token = _extract_token(request)
    if not token:
        fail(401, "Sign in to continue")
    try:
        payload = decode_access_token(token)
        user_id = int(payload["sub"])
        generation = int(payload["v"])
    except (jwt.PyJWTError, KeyError, ValueError, TypeError):
        fail(401, "Sign in to continue")
    user = db.get(User, user_id)
    if not user or not user.is_active or user.generation != generation:
        fail(401, "Sign in to continue")
    return user


def get_optional_user(request: Request, db: Session = Depends(get_db)) -> User | None:
    token = _extract_token(request)
    if not token:
        return None
    try:
        payload = decode_access_token(token)
        user_id = int(payload["sub"])
        generation = int(payload["v"])
    except (jwt.PyJWTError, KeyError, ValueError, TypeError):
        return None
    user = db.get(User, user_id)
    if not user or not user.is_active or user.generation != generation:
        return None
    return user


def require_role(*roles: str):
    def _checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            fail(403, f"This action is restricted to {', '.join(roles)} accounts")
        return user
    return _checker
