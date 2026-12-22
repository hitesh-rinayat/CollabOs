# CollabOS AI — Master Build README (Agent Instructions)

> **Tagline:** Where Local Brands Meet Regional Creators. Where Collaborations Become Business.

This README is both the project documentation **and the build contract for the AI engineering agent (EIGI)**. Read it fully before touching any code. Follow the phases in order. Do not skip the testing gates.

---

## 0. HOW TO USE THIS FILE (READ FIRST)

**You (the agent) are acting as a team:** senior product architect, UI/UX designer, full-stack engineer, database architect, AI engineer and QA tester.

**Your job:** BUILD the actual application. Do not just explain how to build it. Do not stop after the frontend. Do not leave placeholder buttons.

### 0.1 Operating rules

1. **Inspect first.** List the project directory, check installed tools (`node -v`, `npm -v`, `python --version`, `pip --version`, `git --version`). If a stable project already exists, preserve its stack unless there is a strong technical reason to change. Briefly explain the existing architecture before major changes.
2. **Work phase by phase** (Section 17). After every phase: run the app, test, fix errors, update `DEVELOPMENT_STATUS.md`, then continue.
3. **Never overwrite blindly.** Do not remove working functionality without a stated reason.
4. **Honesty over appearance.** If something cannot be implemented reliably, document the limitation. Never fake it (see Section 1: Non-Negotiables).
5. **Commit often** with clear messages (`feat:`, `fix:`, `chore:`, `test:`, `docs:`).
6. **Do not ask the user for decisions that this README already answers.** Only ask when blocked by missing credentials or a genuine contradiction.
7. **Secrets** live in `.env` files only. Provide `.env.example`. Never hard-code keys.

### 0.2 Definition of done

The project is done only when:

- The 27-step Final Acceptance Test (Section 19) passes end to end, with data persisting across refresh and logout/login.
- Every button, form, filter and navigation link works.
- Role permissions are enforced on the **backend**.
- `DEVELOPMENT_STATUS.md` is accurate.
- The app runs with two commands (backend, frontend) or one script.

---

## 1. NON-NEGOTIABLES

These are mandatory and override any convenience.

| #   | Rule                                                                                                                             |
| --- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Every visible button performs a real action. No decorative buttons.                                                              |
| 2   | Every form validates input (client **and** server).                                                                              |
| 3   | Every major action writes to the database.                                                                                       |
| 4   | Navigation works. No dead ends.                                                                                                  |
| 5   | Protected routes require authentication.                                                                                         |
| 6   | Role permissions (Brand vs Creator) are enforced in the **backend**, not just hidden in the UI.                                  |
| 7   | Empty, loading and error states are designed properly.                                                                           |
| 8   | Search, filters, sorting and pagination run against real stored data.                                                            |
| 9   | All seeded data is clearly labelled **SAMPLE DATA**.                                                                             |
| 10  | **No fake integrations.** Do not claim Instagram, YouTube, WhatsApp, email or payment gateways are connected.                    |
| 11  | **No fabricated analytics.** Metrics are manually reported (or demo-labelled).                                                   |
| 12  | **No scraping** of Instagram or YouTube.                                                                                         |
| 13  | **No "Verified" badge** unless verification actually happened (no verification flow = no verified badges; show "Self-reported"). |
| 14  | **Payment tracker only.** Never claim money was transferred.                                                                     |
| 15  | **No API keys in frontend code.** All AI calls go through the backend.                                                           |
| 16  | AI without a key runs in a clearly labelled **Demo Mode**, never pretending to be a live model.                                  |
| 17  | Do not store important data only in `localStorage` (only theme, sidebar state, temp UI state).                                   |
| 18  | Do not auto-approve content. Approval is always an explicit brand action.                                                        |

---

## 2. PRODUCT OVERVIEW

CollabOS AI is a **two-sided creator–brand collaboration management platform**.

- **Brands:** local businesses, D2C brands, startups, agencies, cafes/restaurants, fashion stores, gyms, salons, hotels, event organizers.
- **Creators:** nano/micro influencers, Instagram creators, YouTubers, regional creators (food, fashion, fitness, travel, lifestyle, music/entertainment).

**Initial market:** Nagpur and Maharashtra, architected for expansion to other Indian cities (city/state are data, never hard-coded).

### Problems solved

**Brands:** hard to find suitable creators, unsure about authenticity/engagement, hard to compare profiles, messy negotiation, poor coordination, no central content approval, hard to track performance and spend.

**Creators:** hard to find genuine opportunities, unclear requirements, unclear compensation, missed deadlines, poor communication, delayed payment tracking.

### Core principle

Build a **focused MVP**. Prioritise the **complete brand-to-creator workflow** over breadth. A working end-to-end collaboration beats ten half-built modules.

---

## 3. TECH STACK (DEFAULT DECISIONS)

| Layer        | Choice                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Frontend     | React 18 + TypeScript + Vite                                                                                    |
| Styling      | Tailwind CSS (design tokens in Section 6)                                                                       |
| Routing      | React Router v6                                                                                                 |
| Server state | TanStack Query (React Query)                                                                                    |
| Forms        | React Hook Form + Zod                                                                                           |
| Charts       | Recharts                                                                                                        |
| Icons        | lucide-react                                                                                                    |
| Flowchart    | Mermaid (rendered in "How CollabOS Works") or React Flow                                                        |
| Backend      | Python 3.11+ FastAPI                                                                                            |
| ORM          | SQLAlchemy 2.x                                                                                                  |
| Migrations   | Alembic                                                                                                         |
| Validation   | Pydantic v2                                                                                                     |
| Database     | SQLite (dev) with a clean path to PostgreSQL (use `DATABASE_URL`, avoid SQLite-only features)                   |
| Auth         | JWT (access token) in httpOnly cookie **or** Authorization header; bcrypt/argon2 password hashing               |
| AI           | Provider abstraction in backend (Anthropic/OpenAI-compatible) + Demo Mode fallback                              |
| Testing      | pytest + httpx (backend), Vitest + React Testing Library (frontend), Playwright (E2E, optional but recommended) |

If the environment lacks something, choose the closest maintainable alternative and record the decision in `DEVELOPMENT_STATUS.md`.

---

## 4. REPOSITORY STRUCTURE

```
collabos-ai/
├── README.md
├── DEVELOPMENT_STATUS.md
├── .gitignore
├── scripts/
│   ├── dev.sh                  # starts backend + frontend
│   ├── seed.sh                 # runs seed script
│   └── check_images.py         # verifies every image URL returns 200
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── alembic/versions/
│   ├── app/
│   │   ├── main.py
│   │   ├── core/               # config, security, deps, errors
│   │   ├── db/                 # session, base, seed
│   │   ├── models/             # SQLAlchemy models
│   │   ├── schemas/            # Pydantic schemas
│   │   ├── routers/            # auth, brands, creators, campaigns, ...
│   │   ├── services/           # matching, workflow, notifications, ai, analytics, payments
│   │   └── utils/
│   └── tests/
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tailwind.config.ts
    └── src/
        ├── main.tsx / App.tsx
        ├── config/images.ts    # CENTRALISED image references
        ├── lib/                # api client, auth, utils
        ├── components/         # ui/, layout/, charts/, cards/
        ├── pages/
        │   ├── public/         # Landing, HowItWorks, Explore, Login, Register
        │   ├── brand/
        │   ├── creator/
        │   └── shared/         # Workspace, Notifications, Settings
        ├── hooks/
        └── types/
```

---

## 5. SETUP AND RUN (the agent must make these work and keep them accurate)

### Prerequisites

Node 18+, Python 3.11+, npm.

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
python -m app.db.seed              # loads SAMPLE DATA
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev                        # http://localhost:5173
```

### Environment variables

`backend/.env.example`

```
APP_ENV=development
DATABASE_URL=sqlite:///./collabos.db
SECRET_KEY=
ACCESS_TOKEN_EXPIRE_MINUTES=720
CORS_ORIGINS=http://localhost:5173
ENABLE_DEMO_ACCOUNTS=true
AI_PROVIDER=none                   # none | anthropic | openai
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
AI_MODEL=
MAX_UPLOAD_MB=50
UPLOAD_DIR=./uploads
```

`frontend/.env.example`

```
VITE_API_BASE_URL=http://localhost:8000/api
```

Interactive API docs must be reachable at `http://localhost:8000/docs`.

### Production security requirements

- Set `APP_ENV=production`, a unique `SECRET_KEY` of at least 32 characters, a production database URL, and only the exact HTTPS frontend origins in `CORS_ORIGINS`.
- Keep `ENABLE_DEMO_ACCOUNTS=false`. The sample-data seeder and sample-account login are restricted to development with demo accounts explicitly enabled.
- Enforce TLS at the public ingress and configure its request-body limit to match the backend upload limit. The API also rejects request bodies larger than the configured base64 upload allowance plus JSON overhead.
- Do not use the development `.env.example` values as production credentials.

---

## 6. DESIGN SYSTEM

**Theme:** premium dark SaaS. It must look like a funded startup product, not a college project or generic admin template.

### Tokens

| Token                            | Value     |
| -------------------------------- | --------- |
| `bg-base` (midnight navy)        | `#080B16` |
| `surface` (dark surface)         | `#11172A` |
| `primary` (violet)               | `#7657FF` |
| `primary-glow` (electric purple) | `#9B6DFF` |
| `accent` (cyan)                  | `#35C8E8` |
| `text` (soft white)              | `#F5F6FC` |
| `muted` (grey)                   | `#9299AE` |
| `success` (green)                | `#35C98A` |
| `warning`                        | `#F5B544` |
| `danger`                         | `#F0586B` |

Define these in `tailwind.config.ts` and CSS variables. Do not scatter hex codes in components.

### Style rules

- Font: **Plus Jakarta Sans** (fallback Inter, system-ui).
- Gradients (violet → electric purple, occasional cyan accent) used **sparingly**: hero, primary buttons, key highlights.
- Glassmorphism **selectively** (floating hero cards, modals, top bar), `backdrop-blur` with subtle 1px borders (`white/10`).
- Subtle glowing borders on focus/hover; rounded-2xl cards; consistent 4/8px spacing scale.
- Smooth transitions (150–250ms); animated KPI counters; elegant hover lift.
- Professional icons only (lucide-react), no emoji as icons.

### Avoid

Excess gradients, too many bright colours, crowded dashboards, giant empty spaces, random decoration, pointless animation, generic AI layouts.

### Accessibility

Colour contrast AA on body text, visible focus rings, keyboard-navigable menus/modals, `aria-label` on icon buttons, respect `prefers-reduced-motion`.

### Responsive

Desktop, laptop, tablet, mobile. On mobile: collapsible sidebar (drawer) or bottom navigation, stacked cards, tappable 44px buttons, usable forms, **no horizontal overflow**, optimised images. Test at 360, 768, 1024, 1440 px.

### Shared UI kit (build once, reuse)

`Button`, `Input`, `Select`, `MultiSelect`, `Textarea`, `Modal`, `Drawer`, `Tabs`, `Badge`, `StatusPill`, `Card`, `KpiCard`, `DataTable`, `Pagination`, `Stepper`, `ProgressTracker`, `EmptyState`, `Skeleton`, `Toast`, `ConfirmDialog`, `NotificationBell`, `ImageWithFallback`, `ChartCard`, `SampleDataBadge`, `SelfReportedBadge`.

---

## 7. IMAGE REQUIREMENTS (IMPORTANT)

The app must contain **real visual assets**. Not text and empty rectangles.

### Where images are required

1. **Landing hero:** creator filming content / collaboration atmosphere / modern content studio.
2. **Creator discovery:** portraits, food, fashion, fitness, travel, lifestyle content.
3. **Brand categories:** cafes & restaurants, clothing stores, fitness studios, hotels & travel, beauty & salons.
4. **Campaign cards:** attractive cover images (product/business imagery).
5. **Empty states:** elegant inline SVG illustrations (no campaigns, no applications, no collaborations, no notifications, no messages).

### Implementation rules

- **Centralise** every image reference in `frontend/src/config/images.ts` (keyed by purpose, e.g. `hero.main`, `category.cafe`, `creator.food[0]`, `campaign.fashion[0]`) so they can be swapped later.
- Preferred source order:
  1. Download licensed images (Unsplash/Pexels licence) into `frontend/public/images/` and reference them locally (most reliable).
  2. If downloads are blocked, use Unsplash/Pexels CDN URLs **after verifying each returns HTTP 200** via `scripts/check_images.py`.
  3. Never hotlink unverified URLs. Never guess URLs.
- Record photographer/source credit in `frontend/public/images/CREDITS.md`.
- Use the `ImageWithFallback` component everywhere: on error, swap to a local gradient + icon placeholder. No broken-image icons, ever.
- `object-fit: cover`, fixed aspect ratios (hero 4:3 or 16:10, cards 16:9, avatars 1:1), rounded corners, subtle dark gradient overlays where text sits on images.
- `loading="lazy"` and `decoding="async"` below the fold; explicit `width`/`height` to prevent layout shift.
- Meaningful `alt` text (describe the image; decorative images use `alt=""`).
- Images must be relevant. No random unrelated photos (a food creator gets food/cafe imagery, a gym campaign gets fitness imagery).

### Image QA gate

`python scripts/check_images.py` must report **0 failures** before Phase 5 is marked complete.

---

## 8. APPLICATION AREAS AND ROUTES

### 8.1 Public

| Route                          | Page                                                                |
| ------------------------------ | ------------------------------------------------------------------- |
| `/`                            | Landing page                                                        |
| `/how-it-works`                | Flowchart + lifecycle explanation                                   |
| `/explore/creators`            | Public creator directory (limited view; contact/invite needs login) |
| `/explore/campaigns`           | Public campaign listing (apply needs creator login)                 |
| `/login`, `/register`          | Auth (with account-type selection)                                  |
| `/for-brands`, `/for-creators` | Benefit pages (may be landing anchors)                              |

### 8.2 Brand (`/brand/*`)

`overview`, `creators` (discover), `creators/:id`, `campaigns`, `campaigns/new`, `campaigns/:id`, `campaigns/:id/edit`, `applications`, `collaborations`, `collaborations/:id` (workspace), `messages`, `analytics`, `payments`, `ai-assistant`, `shortlist`, `notifications`, `settings`.

### 8.3 Creator (`/creator/*`)

`overview`, `campaigns` (discover), `campaigns/:id`, `applications`, `invitations`, `collaborations`, `collaborations/:id` (workspace), `submissions`, `earnings`, `analytics`, `studio` (AI Creator Studio), `video-analyzer`, `portfolio`, `notifications`, `settings`.

### 8.4 Route guards

- Unauthenticated → redirect to `/login` with return URL.
- Brand user opening `/creator/*` → redirect to `/brand/overview` (and the API returns 403).
- Creator user opening `/brand/*` → redirect to `/creator/overview` (and the API returns 403).
- After login, redirect by role.

---

## 9. LANDING PAGE SPEC

**Nav:** CollabOS AI logo · Explore Creators · Discover Campaigns · How It Works · For Brands · For Creators · Sign In · Get Started.

**Hero (split layout):**

- Headline: **"Your Next Great Collaboration Starts Here."**
- Subheading: **"Discover creators, launch campaigns, manage collaborations and measure results — all in one intelligent platform."**
- Primary CTA **"Find Creators"** → `/explore/creators` (or brand register).
- Secondary CTA **"Join as Creator"** → `/register?type=creator`.
- Right side: hero image, floating campaign cards, small analytics indicators (labelled sample), subtle motion.

**Sections (in order):** How CollabOS works · Benefits for brands · Benefits for creators · Creator categories · Featured campaigns · Featured creators · Collaboration workflow · FAQ (accordion) · Final CTA · Footer.

Featured campaigns/creators pull from the API (sample data labelled "Demo data"). Every card links to a working page.

---

## 10. AUTHENTICATION AND ONBOARDING

### Features

Register, login, logout, password hashing, JWT session, protected routes, validation, friendly errors, profile persistence, role-based authorization.

### Registration (account type chosen first: Brand | Creator)

**Common:** full name, email, password (min 8, letter + number), city, state, account type.

**Brand:** business name, business category, business description, business location, website/social profile, contact person, contact phone (optional).

**Creator:** creator name, main niche, city, Instagram URL, YouTube URL, follower count, average views, engagement rate, content language(s), collaboration preferences, audience information (age/gender/top city, optional), portfolio links, starting budget (optional), bio.

### Verification honesty

- Every creator stat is stored with `source = "self_reported"`.
- Show a **"Self-reported"** badge next to followers/views/engagement.
- `is_verified` defaults to `false` and is only set by a real verification process. No verification process exists in the MVP, so no one is shown as verified. Document "Verification: not implemented."

### Security checklist

- argon2/bcrypt hashing; never return password hashes.
- Rate-limit login (simple in-memory limiter acceptable).
- Email uniqueness (case-insensitive).
- Generic login failure message (do not reveal which field was wrong).
- CORS restricted to configured origins.
- Role stored on `users.role`; enforced via a FastAPI dependency (`require_role("brand")`, `require_role("creator")`).
- Object-level authorization: a brand can only touch its own campaigns/collaborations; a creator only its own applications/submissions.

---

## 11. DATABASE MODEL

Use SQLAlchemy with proper FKs, indexes, constraints and Alembic migrations. Every table has `id`, `created_at`, `updated_at`. Add `is_sample` (bool) to seeded entities.

### Entities

**users** — id, email (unique), password_hash, full_name, role (`brand`|`creator`), city, state, is_active, is_sample, last_login_at.

**brand_profiles** — user_id (FK, unique), business_name, category, description, location, website, social_url, contact_person, contact_phone, logo_url, cover_url, is_verified (default false).

**creator_profiles** — user_id (FK, unique), display_name, niche, secondary_niches (JSON), city, state, instagram_url, youtube_url, followers, avg_views, engagement_rate, stats_source (`self_reported`), languages (JSON), collab_preferences, audience_info (JSON), portfolio_links (JSON), starting_budget, bio, avatar_url, is_verified (default false).

**campaigns** — brand_id (FK), title, description, industry, objective, product_service, target_audience, preferred_niche, city, platform (`instagram`|`youtube`|`both`), min_followers, max_followers, language, min_engagement_rate, deliverables (JSON list), compensation_type (`fixed`|`range`|`product`|`paid_plus_product`|`negotiable`), budget_min, budget_max, product_details, application_deadline, start_date, submission_deadline, publication_deadline, status (`draft`|`published`|`closed`), cover_image_key, is_sample.

**campaign_applications** — campaign_id, creator_id, status (`applied`|`shortlisted`|`negotiating`|`accepted`|`rejected`|`withdrawn`), proposed_price, content_concept, proposed_deliverables, expected_timeline, portfolio_links, rejection_reason. **Unique (campaign_id, creator_id)** — a creator cannot apply twice.

**invitations** — campaign_id, brand_id, creator_id, message, offered_amount, status (`pending`|`accepted`|`declined`|`expired`).

**proposals** — application_id, author_role (`brand`|`creator`), amount, terms, message, status (`proposed`|`countered`|`accepted`|`declined`). Full negotiation history is stored (append-only).

**collaborations** — campaign_id, brand_id, creator_id, application_id, status (lifecycle enum, Section 12), agreed_amount, compensation_type, product_details, advance_amount, deliverables_summary, started_at, completed_at.

**deliverables** — collaboration_id, type (`ig_reel`|`ig_story`|`ig_post`|`yt_short`|`yt_video`|`other`), description, quantity, due_date, status.

**content_submissions** — collaboration_id, deliverable_id (nullable), version (int), content_url, file_path (nullable), notes, status (`submitted`|`revision_requested`|`approved`|`rejected`), submitted_at, reviewed_at.

**feedback** — submission_id, author_id, kind (`comment`|`revision_request`|`approval`|`rejection`), body, rejection_reason.

**payment_records** — collaboration_id, kind (`advance`|`installment`|`final`|`adjustment`), amount, due_date, paid_on, transaction_reference (optional), invoice_status (`not_issued`|`issued`|`acknowledged`), note, recorded_by.

**campaign_metrics** — collaboration_id, deliverable_id (nullable), views, reach, likes, comments, shares, saves, source (`manual_creator_reported`|`manual_brand_entered`), recorded_by, recorded_on, note. Engagement rate and cost-per-engagement are **computed**, not stored as user input.

**notifications** — user_id, type, title, body, link, is_read, read_at.

**saved_creators** — brand_id, creator_id (unique pair), note. Also **saved_campaigns** — creator_id, campaign_id (unique pair).

**activity_logs** — actor_id, entity_type, entity_id, action, from_status, to_status, metadata (JSON), timestamp.

**messages** (basic) — collaboration_id, sender_id, body, created_at. (Simple per-collaboration thread; no real-time infra required, polling is fine.)

**reference_materials** — collaboration_id, title, url, added_by.

### Relationship notes

- One user ↔ one profile (brand or creator).
- Campaign → many applications → at most one collaboration per accepted application.
- Collaboration → many deliverables, submissions (versioned), payment records, metrics, messages.

---

## 12. COLLABORATION LIFECYCLE (STATE MACHINE)

Implement as a **backend service** (`services/workflow.py`) with an explicit transition table. The frontend only displays and requests transitions; the backend validates.

```
Applied → Shortlisted → Negotiating → Accepted → In Production
→ Submitted → Revision Requested ⇄ Submitted → Approved → Published → Completed
```

### Allowed transitions

| From                                | To                  | Allowed actor    | Condition                                                                                                                                                    |
| ----------------------------------- | ------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Applied                             | Shortlisted         | Brand            | owns campaign                                                                                                                                                |
| Applied / Shortlisted / Negotiating | Rejected            | Brand            | reason required                                                                                                                                              |
| Applied / Shortlisted               | Negotiating         | Brand or Creator | proposal sent                                                                                                                                                |
| Applied / Shortlisted / Negotiating | Accepted            | Brand            | terms (amount, deliverables) set; **creates the collaboration workspace**                                                                                    |
| Any pre-accepted                    | Withdrawn           | Creator          | before acceptance                                                                                                                                            |
| Accepted                            | In Production       | Brand or Creator | both can see agreed terms                                                                                                                                    |
| In Production / Revision Requested  | Submitted           | Creator          | content URL or file present; version increments                                                                                                              |
| Submitted                           | Revision Requested  | Brand            | feedback required                                                                                                                                            |
| Submitted                           | Approved            | Brand            | explicit action only                                                                                                                                         |
| Submitted                           | Rejected submission | Brand            | reason required (creator may resubmit)                                                                                                                       |
| Approved                            | Published           | Creator or Brand | publication URL recorded                                                                                                                                     |
| Published                           | Completed           | Brand            | payment status is **Fully Paid**, or the brand explicitly confirms completion with a recorded note; at least one metrics entry recommended (warn if missing) |

Any invalid transition returns `409 Conflict` with a clear message. Every transition writes an `activity_logs` row and triggers notifications.

### Visual progress tracker

A horizontal stepper (vertical on mobile) showing all stages, current stage highlighted, completed stages checked, revision loop indicated. Both parties see **the same status** from the same record.

---

## 13. FEATURE SPECIFICATIONS

### 13.1 Brand dashboard

- Welcome: "Welcome back, {Business Name}".
- KPI cards (animated counters): Active Campaigns, Total Applications, Shortlisted Creators, Active Collaborations, Pending Approvals, Completed Collaborations, Total Campaign Spend.
- Campaign performance: views, engagement, creator participation, status (from recorded metrics only; show "No data recorded yet" when empty).
- Recent activity feed (from `activity_logs`): new application, invitation accepted, content submitted, deadline approaching.
- Quick actions: Create Campaign, Find Creators, View Applications, Manage Collaborations. All navigate to working pages.

### 13.2 Creator dashboard

- Welcome message.
- Cards: Active Collaborations, Pending Applications, New Invitations, Upcoming Deadlines, Total Earnings, Pending Payments, Recommended Campaigns (matching score).
- Recent activity.
- Quick actions: Discover Campaigns, Update Portfolio, Apply to Campaign, Open Creator Studio.
- "Earnings" = sum of payment records marked paid (tracked, not processed).

### 13.3 Campaign creation (multi-step, validated per step, draft-saveable)

1. **Information:** title, brand name (prefilled), product/service, description, industry, objective, target audience.
2. **Creator requirements:** preferred niche, city, platform, min/max followers, language, min engagement rate.
3. **Deliverables:** multi-select — Instagram Reel, Instagram Story, Instagram Post, YouTube Short, YouTube Video, Other (with quantity).
4. **Compensation:** Fixed budget · Budget range · Product exchange · Paid + product · Negotiable.
5. **Timeline:** application deadline, campaign start, submission deadline, publication deadline (validate chronological order).
6. **Review & publish:** full preview card + brief, then Publish.

After publishing: stored in DB, visible in marketplace, matching creators get a notification/recommendation. Brand can **edit** (with restrictions once collaborations exist) or **close** a campaign. Provide the **"Generate with AI"** button in step 1 (AI Brief Assistant, Section 15).

### 13.4 Creator discovery (brand side)

- Profile cards: avatar, name, niche, city, platforms, followers, avg views, engagement rate (each with Self-reported badge), languages, starting budget, portfolio preview.
- Filters: city, state, category, platform, follower range, avg views range, engagement range, budget, language.
- Search (name/niche/city), sorting (followers, engagement, views, budget, best match), pagination (server-side).
- Creator detail page with portfolio, stats, and actions: **Save to shortlist**, **Send invitation** (choose campaign, message, offered amount).
- When a campaign is selected, show the **match score** per creator.

### 13.5 Matching engine (transparent, deterministic)

Implement in `services/matching.py`. **No arbitrary or LLM-generated scores.**

| Factor               | Weight | Logic                                                                           |
| -------------------- | ------ | ------------------------------------------------------------------------------- |
| Niche compatibility  | 25     | exact = 100%, related niche map = 60%, else 0%                                  |
| Location             | 20     | same city 100%, same state 60%, else 20% (or 100% if campaign is "remote/any")  |
| Platform             | 10     | creator has required platform = 100%, else 0%                                   |
| Follower range       | 10     | inside [min,max] = 100%; scaled falloff outside                                 |
| Engagement rate      | 10     | ≥ min = 100%; scaled below; no min set = full                                   |
| Budget compatibility | 15     | creator starting budget ≤ campaign max = 100%; scaled above; unknown = excluded |
| Language             | 5      | overlap = 100% else 0%                                                          |
| Previous performance | 5      | avg engagement from recorded metrics on past collaborations; excluded if none   |

**Rules:**

- If a factor lacks data (e.g., no budget given), **exclude it and re-normalise** the remaining weights, and list it under "Missing information".
- Output per creator: `score` (0–100, integer), `reasons[]` (met criteria with actual values), `missing_requirements[]` (e.g., "Below minimum followers: 2,100 vs 5,000"), `concerns[]` (e.g., "Stats are self-reported", "No past collaboration data").
- UI: "92% Campaign Match" badge, expandable breakdown showing every factor's contribution.
- Unit-test the algorithm with fixed fixtures (deterministic).
- The same engine powers: creator recommendations for brands, campaign recommendations for creators (reverse direction), and the AI Matching Assistant.

### 13.6 Campaign marketplace (creator side)

- Cards: cover image, brand name, title, industry, location, platform, deliverables, compensation, deadline, application status badge (if applied), match score.
- Filters/search/sort/pagination from real data.
- Detail page: full brief, brand profile, deliverables, compensation, timeline, **Apply** button.
- Actions: Apply, Withdraw (before acceptance), Save campaign, view application status.
- Backend rejects duplicate application (409) and applications after deadline or on closed campaigns.

### 13.7 Applications and negotiation

**Creator submits:** proposed price, content concept, deliverables, expected timeline, portfolio links.
**Brand can:** view applicants (with match score), open profile, shortlist, reject (with reason), invite, accept.
**Negotiation panel:** threaded proposal/counter-proposal history (amount + terms + message), each stored in `proposals`. Either party can propose, counter, accept, or decline. Accepting a proposal sets the agreed terms and enables Accept → creates the collaboration.

### 13.8 Collaboration workspace (central feature)

Tabs/sections on `/…/collaborations/:id`:

1. **Overview:** brand info, creator info, campaign brief, agreed compensation, status tracker.
2. **Deliverables & deadlines:** list with due dates and statuses.
3. **Reference materials:** brand adds links/notes.
4. **Submissions:** versioned history; creator submits URL (and optional file upload if implemented), notes; resubmit.
5. **Feedback & approval:** brand approves, requests revision (feedback required), or rejects (reason required); full revision history timeline.
6. **Publication:** publication URL + date, status.
7. **Performance:** record metrics (Section 13.10).
8. **Payments:** payment tracker (Section 13.9).
9. **Messages:** simple per-collaboration thread.
10. **Activity log.**

Both parties see the same data; each sees only the actions their role allows.

### 13.9 Payment tracker (tracking only)

- Fields: agreed amount, advance amount, remaining amount, due date, status, transaction reference (optional text), invoice status, payment history list.
- Statuses: **Not Started · Advance Paid · Partially Paid · Fully Paid · Overdue** (Overdue is computed: due date passed and balance > 0).
- Who can do what: brand records payments made; creator can confirm receipt/acknowledge and update invoice status. Both see history.
- Reminders: in-app notifications for upcoming and overdue payments (scheduled job or computed on dashboard load; document the approach).
- **A visible disclaimer:** "CollabOS AI tracks payments recorded by users. It does not process or transfer money."
- Computed: outstanding balance = agreed − sum(paid).

### 13.10 Analytics

**Brand:** total expenditure (from recorded payments), creators collaborated with, total reported views/reach/engagement, average engagement rate, cost per engagement (spend ÷ total engagement), campaign-wise table.
**Creator:** total collaborations, total earnings, pending payments, average campaign performance, views/likes/comments/shares/saves.

**Charts (Recharts):** line (views/engagement over time), bar (campaign comparison), donut (compensation or status mix). Date-range and campaign filters.

**Labelling:** every metric shows its source badge: _Manually reported by creator_, _Entered by brand_, or _Demo data_. Include a note: "Social platform APIs are not connected. All metrics are manually reported." Engagement rate = (likes + comments + shares + saves) ÷ views (or reach, state the formula in a tooltip).

### 13.11 Notifications

In-app only. Bell icon with unread count, dropdown for latest, full history page, mark one/all as read. Events:
new application · invitation received · application accepted/rejected · negotiation update · new submission · revision requested · content approved · upcoming deadline (48h) · payment status change · payment overdue.

Email/WhatsApp are **future integrations**. Show them as "Coming soon (not connected)" in Settings; do not fake toggles that do nothing (disable with explanatory text).

### 13.12 Settings

Profile edit, password change, account type shown read-only, notification preferences (in-app only), theme/sidebar preference (localStorage OK), sample-data indicator, logout.

---

## 14. API DESIGN

Base path `/api`. JSON. Consistent error shape:

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "You have already applied to this campaign.",
    "fields": {}
  }
}
```

Pagination: `?page=1&page_size=12` → `{ items, total, page, page_size }`.

### Endpoint groups (agent must implement all)

**Auth** — `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/change-password`

**Profiles** — `GET/PUT /brands/me`, `GET/PUT /creators/me`, `GET /creators` (filters, search, sort, paginate), `GET /creators/{id}`, `GET /brands/{id}`

**Campaigns** — `POST /campaigns` (brand), `GET /campaigns` (marketplace, filters), `GET /campaigns/mine` (brand), `GET /campaigns/{id}`, `PUT /campaigns/{id}`, `POST /campaigns/{id}/publish`, `POST /campaigns/{id}/close`, `GET /campaigns/{id}/matches` (brand; ranked creators)

**Applications** — `POST /campaigns/{id}/apply` (creator), `GET /applications/mine` (creator), `GET /campaigns/{id}/applications` (brand), `POST /applications/{id}/shortlist|reject|accept|withdraw`

**Proposals** — `GET /applications/{id}/proposals`, `POST /applications/{id}/proposals`, `POST /proposals/{id}/accept|decline`

**Invitations** — `POST /invitations` (brand), `GET /invitations/mine` (creator), `POST /invitations/{id}/accept|decline`

**Shortlist/Saved** — `GET/POST/DELETE /shortlist`, `GET/POST/DELETE /saved-campaigns`

**Collaborations** — `GET /collaborations` (own), `GET /collaborations/{id}`, `POST /collaborations/{id}/transition`, `GET /collaborations/{id}/activity`

**Deliverables & references** — `GET/POST/PUT /collaborations/{id}/deliverables`, `GET/POST /collaborations/{id}/references`

**Submissions & feedback** — `POST /collaborations/{id}/submissions` (creator), `GET /collaborations/{id}/submissions`, `POST /submissions/{id}/approve|request-revision|reject` (brand), `POST /submissions/{id}/comments`

**Publication** — `POST /collaborations/{id}/publish-record`

**Payments** — `GET/POST /collaborations/{id}/payments`, `PUT /payments/{id}`, `GET /collaborations/{id}/payment-summary`

**Metrics** — `GET/POST /collaborations/{id}/metrics`, `PUT /metrics/{id}`

**Analytics** — `GET /analytics/brand`, `GET /analytics/creator` (date range + campaign filters)

**Notifications** — `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all`, `GET /notifications/unread-count`

**Messages** — `GET/POST /collaborations/{id}/messages`

**Dashboard** — `GET /dashboard/brand`, `GET /dashboard/creator`

**AI** — `GET /ai/status` (returns `{mode: "live"|"demo", provider}`), `POST /ai/campaign-brief`, `POST /ai/match-creators`, `POST /ai/creator-studio`, `POST /ai/insights`, `POST /ai/assistant`, `POST /ai/video-analyze`

**Meta** — `GET /health`, `GET /meta/categories` (niches, industries, languages, cities)

### Authorization matrix (enforce server-side, test it)

| Action                            |            Brand            |            Creator             |
| --------------------------------- | :-------------------------: | :----------------------------: |
| Create/edit/close campaign        |          Own only           |             ❌ 403             |
| Apply to campaign                 |           ❌ 403            |               ✅               |
| Shortlist/reject/accept applicant |        Own campaign         |             ❌ 403             |
| Submit content                    |           ❌ 403            |       Own collaboration        |
| Approve/request revision          |      Own collaboration      |             ❌ 403             |
| Record payment made               |      Own collaboration      |  ❌ (can acknowledge receipt)  |
| Record metrics                    | ✅ (labelled brand-entered) | ✅ (labelled creator-reported) |
| View a collaboration              |      Participant only       |        Participant only        |

---

## 15. AI FEATURES

### 15.1 Architecture

`services/ai/` with a provider interface:

```python
class AIProvider(Protocol):
    def generate(self, system: str, prompt: str, json_schema: dict | None) -> AIResult: ...
```

Implementations: `AnthropicProvider`, `OpenAIProvider`, `DemoProvider`.

- Provider chosen by `AI_PROVIDER` + key presence. Missing key → `DemoProvider`.
- `GET /ai/status` tells the UI the mode. **Every AI screen shows a banner**: "Demo Mode — template-based output, no live AI model" or "Live AI — powered by {provider}".
- `DemoProvider` returns useful, template/rule-based output (not lorem ipsum) and is clearly labelled in every response (`"mode": "demo"`).
- Request timeouts, retries, graceful errors, input length limits, basic prompt-injection hygiene (treat user/DB text as data), no secrets in logs.
- Structured outputs validated with Pydantic before returning.

### 15.2 AI Campaign Brief Assistant

Input: business category, objective, target audience, budget, preferred deliverables (+ rough free text).
Output: title, description, creator requirements, deliverable recommendations, suggested timeline, brief improvement suggestions.
UX: result fills the campaign form; brand can **edit and save**. Nothing is auto-published.

### 15.3 AI Creator Matching Assistant

Natural language query, e.g. _"Find food creators in Nagpur who make restaurant review videos and fit my campaign budget."_
Flow: parse intent → structured filters (LLM in live mode; rule-based parser in demo mode) → **query the real database** → rank with the matching engine → return creators with explanations. Never invent creators. If none match, say so and suggest relaxing filters.

### 15.4 AI Creator Studio (Hindi + English)

Tools: hook generator, caption generator, hashtag recommendations, short-form script generator, CTA generator, content idea generator, content repurposing, brand collaboration pitch generator.
Selectors: platform (Instagram Reels, YouTube Shorts, YouTube videos, LinkedIn, other), niche, tone, language (Hindi/English/Hinglish), target audience.
Copy-to-clipboard and "save to my notes" are optional. **Do not promise virality**; include a small note: "Suggestions only; results vary."

### 15.5 AI Campaign Insights

Computed from **actual recorded data** (SQL aggregations first, LLM only to phrase them): which campaigns get more applications, creators with higher reported engagement, pending approvals, upcoming deadlines, spend trends. If data is insufficient, state that. **No invented statistics.**

### 15.6 AI Business Assistant (chat)

- Brand questions: best-matching creators, campaigns pending approval, campaign expenditure, collaboration with best engagement.
- Creator questions: campaigns matching my niche, pending payments, active collaborations, help writing a proposal.
- Implementation: **tool/function-calling over safe, read-only, role-scoped query functions** (e.g., `get_pending_approvals(user)`, `get_spend_summary(user)`). The assistant answers only from returned data and says "I don't have that information" otherwise. Users can never access another user's data through the assistant. Demo mode: keyword-intent router calling the same functions.

### 15.7 AI Video Analyzer (Phase 6, optional but specified)

- Upload UI (mp4/mov/webm, size limit, validation, progress).
- **Real analysis only.** If a multimodal/video-capable model is configured, extract frames (ffmpeg) and audio, and send to the model to evaluate: opening hook, first 3 seconds, storytelling, pacing, audio clarity, visual engagement, CTA effectiveness. Output: report, alternative hooks, editing suggestions, improvement recommendations.
- If ffmpeg or a video-capable model is unavailable: show an honest message ("Video analysis requires a video-capable AI model and ffmpeg, which are not configured.") and offer the **script/metadata-based analysis** (user pastes script or description) clearly labelled as text-only analysis. Never fabricate a video report.

---

## 16. SEED DATA (SAMPLE DATA)

Script: `python -m app.db.seed`. Idempotent (safe to rerun; optionally `--reset`).
All seeded rows: `is_sample = true` and display a **"SAMPLE DATA"** badge in the UI. Use realistic Indian names, cities, budgets (₹).

| Entity         | Count | Notes                                                                                                                                     |
| -------------- | :---: | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Brands         |   5   | e.g., a Nagpur cafe, a clothing store, a gym/fitness studio, a salon, a hotel/travel business (invent names; no real businesses)          |
| Creators       |  12   | mix of food, fashion, fitness, travel, lifestyle, music; Nagpur, Pune, Mumbai, Nashik, Aurangabad; Hindi/Marathi/English; varied stats    |
| Campaigns      |   6   | published, varied compensation types and deadlines; one closed                                                                            |
| Applications   |   5   | varied statuses (applied, shortlisted, negotiating, rejected)                                                                             |
| Collaborations |   3   | at different stages: one _In Production_, one _Submitted_ (revision history present), one _Published/Completed_ with payments and metrics |

### Development demo accounts (shown only outside production when `ENABLE_DEMO_ACCOUNTS=true`)

| Role    | Email                      |
| ------- | -------------------------- |
| Brand   | `brand@demo.collabos.ai`   |
| Creator | `creator@demo.collabos.ai` |

Demo credentials are available through the development-only health response when demo accounts are enabled; they are not included in the frontend bundle. Never seed or enable demo accounts in production.

---

## 17. PHASED BUILD PLAN (WITH TESTING GATES)

After each phase: run everything, test, fix, update `DEVELOPMENT_STATUS.md`, commit.

### PHASE 0 — Discovery and roadmap

- Inspect environment and any existing code.
- Write a short architecture note and the roadmap into `DEVELOPMENT_STATUS.md`.
- Decide and record the stack (default in Section 3).

### PHASE 1 — Foundation

- Repo scaffolding, config, `.env.example`, lint/format.
- DB models + first Alembic migration.
- Auth (register/login/logout/me), role dependencies.
- Design system + UI kit + app shell (separate Brand and Creator layouts, responsive sidebar).
- Landing page, Login/Register with brand + creator onboarding.
- Both dashboards (real data, empty states).
- Seed script (base accounts at minimum).
- **Gate:** register + login as both roles; correct redirect; role guard returns 403 on cross-role API calls; landing page responsive; zero console errors.

### PHASE 2 — Marketplace

- Campaign CRUD + multi-step creation + publish/close/edit.
- Campaign marketplace + detail page.
- Creator directory + filters/search/sort/pagination + profile pages + shortlist.
- Applications (apply/withdraw/duplicate prevention), invitations.
- Matching engine + unit tests + UI breakdown.
- Notifications core (bell, history, mark read).
- **Gate:** brand publishes a campaign → creator sees it → applies → brand sees applicant with match score. Filters work against DB. Duplicate apply blocked.

### PHASE 3 — Collaboration

- Proposals/negotiation.
- Accept → collaboration workspace creation.
- State machine service + progress tracker.
- Deliverables, references, submissions (versioned), feedback, approve/revision/reject.
- Publication record.
- Payment tracker + reminders.
- Metrics recording.
- Messages thread.
- **Gate:** full lifecycle works with both roles (Applied → Completed). Invalid transitions return 409. Everything persists after refresh and re-login.

### PHASE 4 — Analytics and AI

- Analytics endpoints + charts (brand and creator) with source labelling.
- AI provider abstraction + Demo Mode + status banner.
- Brief Assistant, Matching Assistant, Creator Studio, Insights, Business Assistant.
- "How CollabOS Works" page with the flowchart (Section 18).
- **Gate:** AI works in Demo Mode with no key (clearly labelled); live mode works when a key is supplied; assistant answers only from DB; charts render with real/demo-labelled data.

### PHASE 5 — Polish and QA

- Visual review of every page; spacing/alignment consistency.
- Image audit (`check_images.py` → 0 failures), fallbacks verified.
- Responsive pass at 360/768/1024/1440.
- Click-through every button and form (checklist in `DEVELOPMENT_STATUS.md`).
- Accessibility pass (focus, labels, contrast).
- Fix console and backend errors; add loading/error/empty states everywhere.
- Run backend + frontend test suites; run the Final Acceptance Test.
- **Gate:** Section 19 passes fully.

### PHASE 6 — Optional extensions

- AI Video Analyzer (Section 15.7).
- File upload for content submissions (validate type/size, store outside web root, serve via authorized endpoint).
- Playwright E2E automation of the acceptance test.
- Docker Compose + PostgreSQL migration notes.

---

## 18. HOW COLLABOS WORKS — FLOWCHART (implement as a page AND as real logic)

Render this with Mermaid (or React Flow) on `/how-it-works`, styled to the dark theme. The diagram must match the actual application logic and status names.

```mermaid
flowchart TD
    A([START]) --> B[Landing Page]
    B --> C{Select Account Type}
    C -->|Brand| D[Brand Signup]
    C -->|Creator| E[Creator Signup]
    D --> F[Brand Profile]
    E --> G[Creator Profile]
    F --> H[Brand Dashboard]
    G --> I[Creator Dashboard]
    H --> J[Create Campaign]
    I --> K[Discover Campaigns]
    J --> L[Publish Campaign]
    K --> M[Apply to Campaign]
    L --> N[Application Management]
    M --> N
    N --> O[Shortlist / Review]
    O --> P[Negotiation]
    P --> Q[Collaboration Accepted]
    Q --> R[Shared Collaboration Room]
    R --> S[Content Production]
    S --> T[Content Submission]
    T --> U{Brand Review}
    U -->|Revision Requested| V[Resubmit]
    V --> T
    U -->|Approved| W[Publish Content]
    W --> X[Performance Recording]
    X --> Y[Payment Tracking]
    Y --> Z[Collaboration Completed]
    Z --> END([END])
```

Add clear status indicators per node (colour-coded pill showing the matching lifecycle status) and an interactive legend. On the same page include a plain-language explanation of each stage for brands and creators.

---

## 19. FINAL ACCEPTANCE TEST (MUST PASS)

Run manually (and automate with Playwright if possible). Record the result in `DEVELOPMENT_STATUS.md`.

1. Open the public landing page.
2. Register as a **brand**.
3. Complete brand onboarding.
4. Open the brand dashboard.
5. Create a campaign (all 6 steps).
6. Publish it.
7. Log out.
8. Register (or log in) as a **creator**.
9. Complete creator onboarding.
10. Discover the published campaign.
11. Open campaign details.
12. Apply with a proposal.
13. Log in as the brand.
14. Review the application.
15. Accept the creator.
16. Open the collaboration workspace.
17. Review deliverables and deadlines.
18. Log in as the creator.
19. Submit content.
20. Log in as the brand.
21. Request a revision (with feedback).
22. Resubmit content as the creator.
23. Approve the content as the brand.
24. Mark the content as published.
25. Record campaign performance.
26. Update payment status.
27. Complete the collaboration.

**Persistence check:** after each major step, refresh the page; at the end, log out and back in as both users. All data, statuses, history, notifications and payments must still be present.

### Additional QA checklist

- [ ] Brand calling creator-only endpoints gets 403 (and vice versa), verified with automated tests.
- [ ] Creator cannot apply twice to the same campaign.
- [ ] Brand cannot open another brand's collaboration (403/404).
- [ ] Invalid state transition returns 409.
- [ ] Every sidebar link, every button, every form validated.
- [ ] Empty states render for new accounts (no campaigns, applications, collaborations, notifications).
- [ ] Loading skeletons visible on slow responses; errors are understandable.
- [ ] No horizontal scroll at 360px.
- [ ] No broken images; fallbacks work (test by blocking image requests).
- [ ] No API keys in the frontend bundle (`grep` the build output).
- [ ] Demo Mode banner visible when no AI key; AI never claims to be live in demo mode.
- [ ] No "Verified" badge appears anywhere in the MVP.
- [ ] Payment screens include the "tracking only" disclaimer.
- [ ] Analytics screens include source labels and the "APIs not connected" note.
- [ ] Zero browser console errors on main flows; zero unhandled backend exceptions.

---

## 20. TESTING REQUIREMENTS

**Backend (pytest):** auth, role guards, every state transition (valid + invalid), duplicate application, matching algorithm fixtures, payment calculations (balance, overdue), metrics calculations (engagement rate, cost per engagement), notification creation, seed idempotency.

**Frontend (Vitest/RTL):** form validation, route guards, key components (StatusPill, ProgressTracker, MatchBadge, ImageWithFallback).

**E2E (Playwright, recommended):** the 27-step acceptance scenario.

Provide `npm test` and `pytest` commands in the README.

---

## 21. DEVELOPMENT_STATUS.md (maintain continuously)

Create at Phase 0 and update after every phase. Required sections:

```markdown
# CollabOS AI — Development Status

_Last updated: YYYY-MM-DD HH:MM_

## Architecture summary

## Completed features

## Features in progress

## Features not implemented

## Known bugs

## Integration status

(Instagram API: not connected · YouTube API: not connected · Email: not connected ·
WhatsApp: not connected · Payment gateway: not implemented (tracker only) ·
AI: Demo Mode / Live (provider))

## Test results (phase-by-phase, acceptance test result)

## How to run

## Demo account details

## Decisions & limitations
```

---

## 22. SECURITY AND PRIVACY CHECKLIST

- Hash passwords; never log them; never return hashes.
- JWT secret from env; sensible expiry.
- Server-side validation on every input; parameterised queries (ORM).
- Escape/sanitise user text rendered in the UI (no `dangerouslySetInnerHTML` on user content).
- Validate and sanitise URLs (only `http/https`).
- Upload safety (if enabled): type/size allow-list, random filenames, no execution, authorised download.
- CORS restricted; basic rate limiting on auth and AI endpoints.
- Object-level authorisation on every ID-based endpoint.
- Privacy: creators' contact details are not exposed publicly; public pages show limited profile fields.
- No scraping; no use of unofficial platform APIs.

---

## 23. SCALABILITY NOTES (design for it, don't over-build)

- City/state/niche lists driven by data/config, so new Indian cities need no code changes.
- Keep SQLAlchemy models portable (no SQLite-only types) and document PostgreSQL migration (`DATABASE_URL`, Alembic).
- Service layer separated from routers so a background worker (e.g., for reminders, video analysis) can be added later.
- Future integrations (clearly **not implemented now**): Instagram Graph API, YouTube Data API, email, WhatsApp Business API, payment gateway, creator verification.

---

## 24. FINAL INSTRUCTIONS TO THE AGENT

Prioritise, in this order:

1. Complete functionality
2. Consistent user experience
3. Professional visual design
4. Persistent database
5. Correct business workflow
6. Maintainable architecture
7. Reliable testing

Do not build every module simultaneously. Get the **end-to-end brand-to-creator collaboration** working first, then layer on AI and analytics, then polish.

If an integration requires credentials, build the integration structure securely, document the required configuration, and **do not fabricate a successful connection**.

If a feature cannot be implemented reliably, explain the limitation rather than creating a fake working appearance.

**The final product goal:** a premium, visually attractive, fully navigable and functional CollabOS AI application demonstrating a real end-to-end collaboration between a local business and a regional creator — impressive enough for a startup demo, an FDE internship interview, a real customer discovery meeting, and future product expansion.

**BUILD THE ACTUAL APPLICATION. DO NOT JUST EXPLAIN HOW TO BUILD IT.**
