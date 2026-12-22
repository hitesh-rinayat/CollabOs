#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../backend"
PY=.venv/bin/python
[[ -f .venv/Scripts/python.exe ]] && PY=.venv/Scripts/python.exe
"$PY" -m alembic upgrade head
"$PY" -m seeders.seed "$@"
