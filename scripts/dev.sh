#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cd backend
PY=.venv/bin/python; [[ -f .venv/Scripts/python.exe ]] && PY=.venv/Scripts/python.exe
"$PY" -m alembic upgrade head
"$PY" -m app.db.seed
"$PY" -m uvicorn app.main:app --host 127.0.0.1 --port 8000 & api=$!
trap 'kill "$api" 2>/dev/null || :' EXIT
cd ../frontend; npm run dev -- --host localhost --strictPort