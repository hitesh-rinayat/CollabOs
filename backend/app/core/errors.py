from fastapi import HTTPException
from fastapi.responses import JSONResponse

STATUS_CODES = {
    400: "BAD_REQUEST",
    401: "UNAUTHENTICATED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    409: "CONFLICT",
    422: "VALIDATION",
    429: "RATE_LIMITED",
    413: "PAYLOAD_TOO_LARGE",
}


def fail(status_code: int, message: str, fields: dict[str, str] | None = None) -> None:
    raise HTTPException(status_code=status_code, detail={"message": message, "fields": fields or {}})


def error_response(status_code: int, message: str, fields: dict[str, str] | None = None) -> JSONResponse:
    return JSONResponse(
        {
            "error": {
                "code": STATUS_CODES.get(status_code, "ERROR"),
                "message": message,
                "fields": fields or {},
            }
        },
        status_code=status_code,
    )
