import re
from typing import Any
from pydantic import BaseModel, ConfigDict, Field


class StrictBase(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, allow_inf_nan=False)


class OutBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


def validate_http_url(val: str) -> str:
    if not val:
        return ""
    if not re.match(r"^https?://[^\s/$.?#].[^\s]*$", val, re.IGNORECASE):
        raise ValueError("URL must start with http:// or https://")
    return val


class ErrorDetail(OutBase):
    code: str = Field(description="Machine-readable error code (e.g., CONFLICT, VALIDATION, FORBIDDEN)")
    message: str = Field(description="Human-readable error description")
    fields: dict[str, str] = Field(default_factory=dict, description="Optional field-level validation messages")


class ErrorResponse(OutBase):
    error: ErrorDetail


class OkResponse(OutBase):
    ok: bool = True
    message: str | None = None


class StatusOkResponse(OutBase):
    ok: bool = True
    status: str


class PaginatedMeta(OutBase):
    total: int
    page: int
    page_size: int


STANDARD_ERROR_RESPONSES: dict[int | str, dict[str, Any]] = {
    401: {"model": ErrorResponse, "description": "Authentication required or session expired"},
    403: {"model": ErrorResponse, "description": "Forbidden for current user role or resource ownership"},
    404: {"model": ErrorResponse, "description": "Requested resource not found"},
    409: {"model": ErrorResponse, "description": "Conflict with current state or duplicate record"},
    422: {"model": ErrorResponse, "description": "Validation error"},
}
