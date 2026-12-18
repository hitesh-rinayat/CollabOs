"""Verify every image reference in frontend/src/config/images.ts exists locally or returns HTTP 200."""
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IMAGES_TS = ROOT / "frontend" / "src" / "config" / "images.ts"
PUBLIC_DIR = ROOT / "frontend" / "public"


def main() -> int:
    text = IMAGES_TS.read_text(encoding="utf-8")
    srcs = re.findall(r"src:\s*['\"]([^'\"]+)['\"]", text)
    if not srcs:
        print("No image src entries found in images.ts")
        return 1

    failures = 0
    for src in srcs:
        if src.startswith("/"):
            local_path = PUBLIC_DIR / src.lstrip("/")
            if local_path.exists() and local_path.stat().st_size > 0:
                print(f"[OK] local {src} ({local_path.stat().st_size} bytes)")
            else:
                print(f"[FAIL] missing local image: {local_path}")
                failures += 1
        elif src.startswith("http://") or src.startswith("https://"):
            try:
                req = urllib.request.Request(src, method="HEAD", headers={"User-Agent": "CollabOS-ImageCheck/1.0"})
                with urllib.request.urlopen(req, timeout=10) as resp:
                    if 200 <= resp.status < 300:
                        print(f"[OK] remote {src} ({resp.status})")
                    else:
                        print(f"[FAIL] remote {src} returned {resp.status}")
                        failures += 1
            except Exception as exc:
                print(f"[FAIL] remote {src} error: {exc}")
                failures += 1
        else:
            print(f"[FAIL] unsupported image path: {src}")
            failures += 1

    print(f"\nImage check complete: {len(srcs)} checked, {failures} failures.")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
