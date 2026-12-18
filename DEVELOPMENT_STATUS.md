# CollabOS AI — Development Status

_Last updated: 2026-12-18 19:38_

## Architecture summary
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v6, TanStack Query, Recharts, Lucide React. Organized modularly into:
  - `src/components/ui/` (Button, Card, FormControls, Badge, ImageWithFallback, KpiCard, MatchBadge, ProgressTracker, Tabs, Modal, States, DataDisplay, Toast, NotificationBell)
  - `src/components/layout/` (`PublicLayout`, `WorkspaceShell`)
  - `src/components/cards/` (`CampaignCard`, `CreatorCard`)
  - `src/components/charts/` (`AnalyticsCharts`)
  - `src/hooks/` (`useMetaCategories`, `useAiStatus`)
  - `src/pages/{public,brand,creator,shared}/` (one feature/page per file)
- **Backend:** Python 3.14 FastAPI, SQLAlchemy 2.x, Alembic, Pydantic v2, PostgreSQL (`DATABASE_URL`, with SQLite compatibility for isolated pytest runs). Organized modularly into:
  - `app/schemas/` (`common`, `auth`, `profiles`, `campaigns`, `applications`, `collaborations`, `analytics`, `ai`, `meta`) with full `response_model` definitions, OpenAPI tags, summaries, and `BearerAuth` + `SessionCookie` security schemes at `/docs`
  - `app/routers/` (`auth`, `profiles`, `campaigns`, `applications`, `proposals`, `invitations`, `saved`, `collaborations`, `submissions`, `payments`, `metrics`, `analytics`, `dashboard`, `notifications`, `ai`, `meta`)
  - `app/services/` (`workflow`, `matching`, `payments`, `analytics`, `notifications`, `ai/`)

## Completed features
- **Auth & RBAC:** Registration (Brand & Creator onboarding), login/logout, password hashing (Argon2), JWT in `httpOnly` cookie + Bearer header, password change, notification preferences, rate limiting, and server-side role/object ownership guards (401/403).
- **Discovery & Marketplace:** Public & authenticated Creator directory and Campaign marketplace with server-side search, filters, sorting, pagination, shortlist, and saved campaigns.
- **Deterministic Matching Engine (`services/matching.py`):** Weighted 0–100% scoring with re-normalization for missing fields, reasons, missing requirements, and self-reported concerns.
- **Campaign Builder & Management:** 6-step validated campaign builder (with AI Brief Assistant), draft/publish/close lifecycle, edit restrictions once collaborations start.
- **Applications, Invitations & Negotiation:** Apply, duplicate prevention (409), shortlist, reject with reason, withdraw, direct invitations, and append-only proposal/counter-proposal threads.
- **Collaboration Workspace:** Shared room with backend-enforced state machine (`Applied → Shortlisted → Negotiating → Accepted → In Production → Submitted ⇄ Revision Requested → Approved → Published → Completed`), deliverables, brand reference materials, versioned submissions (URL + validated file upload), explicit brand approval/revision/rejection feedback, publication recording, manual performance metrics, payment tracker, collaboration messages, and audit activity log.
- **Analytics & Payment Tracker:** Brand and Creator KPI dashboards, Recharts time-series/bar/donut charts with date and campaign filters, explicit disclaimers ("tracking only", "APIs not connected", "Self-reported", "SAMPLE DATA").
- **AI Suite (`services/ai/`):** Provider abstraction (`GeminiProvider`, `OpenAIProvider`, `AnthropicProvider`, `DemoProvider`) with Demo Mode fallback, Campaign Brief Assistant, Natural-Language Creator Matcher, AI Creator Studio (English/Hindi/Hinglish + saved notes), DB-grounded Insights, Read-only Business Assistant, and honest Video/Script Analyzer.
- **Notifications & Settings:** In-app notification bell + inbox, due/overdue reminder sync, profile editing, password update, and disabled placeholders for future Email/WhatsApp integrations.

## Features in progress
- None for MVP scope.

## Features not implemented
- Live social platform integrations (Instagram Graph API, YouTube Data API) — metrics are manually reported and creator stats carry `Self-reported` badges.
- Real creator verification flow (`is_verified` remains `false`).
- Payment gateway money transfer (tracker only).
- Email and WhatsApp external delivery (marked "Coming soon (not connected)" in Settings).
- Live video frame/audio extraction via `ffmpeg` (falls back honestly to text/script analysis when `ffmpeg` or a video-capable model is unavailable).

## Known bugs
- When `AI_PROVIDER=gemini` is configured in an environment without outbound access to `generativelanguage.googleapis.com` (e.g. policy-restricted network), live Gemini calls fall back gracefully to Demo Mode responses in `services/ai/assistant.py`.

## Integration status
Instagram API: not connected · YouTube API: not connected · Email: not connected · WhatsApp: not connected · Payment gateway: not implemented (tracker only) · Creator verification: not implemented · AI: Live (`gemini-1.5-flash` configured via `google-genai`) with automatic `DemoProvider` fallback.

## Test results
- **Backend (`pytest -v`):** 7 passed (auth & role guards, full collaboration lifecycle & security, AI demo mode & seed idempotency, deterministic matching engine, marketplace filters & duplicate apply, OpenAPI completeness, invitations/saved-campaigns/notes/submissions-mine).
- **Frontend (`npm test -- --run`):** 7 passed (StatusPill, ProgressTracker, MatchBadge, ImageWithFallback fallback, ProtectedRoute redirect, RegisterPage password validation, ErrorState & ToastProvider).
- **Frontend Build (`npm run build`):** `tsc --noEmit` + Vite production bundle succeeds with 0 TypeScript or build errors.
- **Image QA (`python scripts/check_images.py`):** 7 checked, 0 failures.

## How to run
1. **Backend:**
   ```bash
   cd backend
   .venv\Scripts\activate   # or source .venv/bin/activate
   alembic upgrade head
   python -m app.db.seed
   uvicorn app.main:app --reload --port 8000
   ```
   OpenAPI / Swagger docs: `http://localhost:8000/docs`
2. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   App URL: `http://localhost:5173`

## Demo account details
Shown on `/login` when `ENABLE_DEMO_ACCOUNTS=true`:
- **Brand:** `brand@demo.collabos.ai` / `Demo@12345`
- **Creator:** `creator@demo.collabos.ai` / `Demo@12345`

## Decisions & limitations
- Uses PostgreSQL locally (`DATABASE_URL` in `backend/.env`) with portable SQLAlchemy models so SQLite works seamlessly in automated test suites.
- Uses `google-genai` SDK for Gemini alongside `httpx` clients for OpenAI and Anthropic.
- All toast feedback, inline form alerts, and `ErrorState` retry cards are standardized across every mutation and query.
