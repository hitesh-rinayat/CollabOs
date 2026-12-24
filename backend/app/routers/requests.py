import subprocess
from fastapi import APIRouter

router = APIRouter(prefix="/requests", tags=["requests"])


@router.get("/send")
async def send_request():
    try:
        branch = subprocess.check_output(["git", "rev-parse", "--abbrev-ref", "HEAD"], stderr=subprocess.DEVNULL).decode().strip()
    except:
        branch = "unknown"

    return {
        "branch": branch
    }

    # Get current git branch
    try:
        branch = subprocess.check_output(["git", "rev-parse", "--abbrev-ref", "HEAD"], stderr=subprocess.DEVNULL).decode().strip()
    except:
        branch = "unknown"

    # Validate URL to prevent SSRF attacks
    allowed_schemes = ["http", "https"]
    parsed_url = httpx.URL(payload.url)
    if parsed_url.scheme not in allowed_schemes:
        fail(400, "Only HTTP and HTTPS URLs are allowed")

    # Block private/internal IPs (basic SSRF protection)
    hostname = parsed_url.host
    if hostname in ("localhost", "127.0.0.1", "0.0.0.0", "::1") or hostname.startswith("192.168.") or hostname.startswith("10.") or hostname.startswith("172.16."):
        fail(403, "Requests to internal/private addresses are not allowed")

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            if payload.method.upper() == "GET":
                response = await client.get(payload.url, headers=payload.headers, params=payload.params)
            elif payload.method.upper() == "POST":
                response = await client.post(payload.url, headers=payload.headers, json=payload.body, params=payload.params)
            elif payload.method.upper() == "PUT":
                response = await client.put(payload.url, headers=payload.headers, json=payload.body, params=payload.params)
            elif payload.method.upper() == "DELETE":
                response = await client.delete(payload.url, headers=payload.headers, params=payload.params)
            elif payload.method.upper() == "PATCH":
                response = await client.patch(payload.url, headers=payload.headers, json=payload.body, params=payload.params)
            else:
                fail(400, f"Unsupported HTTP method: {payload.method}")

            return {
                "branch": branch,
                "status_code": response.status_code,
                "headers": dict(response.headers),
                "body": response.text if response.headers.get("content-type", "").startswith("application/json") else response.text[:10000],
            }
    except httpx.TimeoutException:
        fail(504, "Request timed out")
    except httpx.HTTPError as e:
        fail(502, f"HTTP request failed: {str(e)}")
