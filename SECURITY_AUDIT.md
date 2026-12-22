# Security Audit

**Audit date:** 2026-12-22  
**Verdict:** **BLOCKED**

## Scope and architecture

The supplied project is not MERN. It is a React 18/TypeScript/Vite frontend and a Python FastAPI backend, using SQLAlchemy with PostgreSQL configured by default and SQLite in tests. Authentication uses JWTs, Argon2 password hashes, an HttpOnly session cookie, and an Authorization bearer-token fallback. Content files are accepted as base64 JSON and stored on the backend filesystem. Optional AI calls use Gemini, OpenAI, or Anthropic; payment functionality is record-keeping only. The current Node/Python runtime versions and deployed environment were not independently verified.

The review covered the API routers, core auth/configuration, schemas, models, serializers, AI provider/matching path, frontend API/auth code, seed logic, README, and development status. No live or third-party system was tested.

## Findings

| ID | Severity | File:line | Issue | Attack scenario | Fix | Status |
|---|---|---|---|---|---|---|
| F-01 | 🟠 HIGH | `backend/app/routers/applications.py:673-700`; `backend/app/routers/campaigns.py:191-207` | Saved campaigns previously bypassed draft visibility. Save and listing paths now restrict campaigns to creator-visible statuses. | An authenticated creator could previously save or guess another brand’s draft campaign ID and retrieve its details. | Both save and listing now exclude drafts; a regression test was added. | Fixed in code; test not run |
| F-02 | 🟠 HIGH | `backend/app/db/seed.py:32-52`; `backend/app/routers/auth.py:129-136`; `backend/app/routers/analytics_ai_meta.py:61-73` | Demo accounts previously used a fixed source-defined password without production seeding/login guards. | If the seeder had run against production, the seeded accounts could be used by anyone who knew the source-defined credential. | Seeder and sample login are now restricted to development with demo accounts enabled; credentials are returned only by the development health response and are no longer hard-coded in frontend code. Verify and remove any existing production sample accounts. | Fixed in code; production data not inspected |
| F-03 | 🟡 MEDIUM | `backend/app/routers/analytics_ai_meta.py:316-327`; `backend/app/services/ai/assistant.py:151` | The AI match endpoint previously loaded a supplied campaign ID without checking ownership. | A brand could obtain creator rankings computed against another brand’s private campaign. | Route now returns not-found unless the supplied campaign belongs to the current brand. | Fixed in code; test not run |
| F-04 | 🟡 MEDIUM | `backend/app/routers/collaborations.py:215-233`; `backend/app/schemas/api_schemas.py:219-224` | Creator participants could previously set a deliverable status to `approved`. | A creator could mark their deliverable approved without brand approval. | Server now rejects creator approval attempts, and the UI omits the approval option for creators. | Fixed in code; test not run |
| F-05 | 🟡 MEDIUM | `backend/app/main.py:14-58`; `backend/app/routers/collaborations.py:358-371`; `backend/app/schemas/api_schemas.py:243` | Base64 upload input previously had no pre-decode bound and no application request-body cap. | A registered creator could send an arbitrarily large body and cause high memory use before file-size rejection. | ASGI middleware now caps request bodies based on the configured upload size; the upload route checks encoded length before decoding. Regression tests were added. | Fixed in code; tests not run |
| F-06 | 🟡 MEDIUM | `backend/app/core/config.py:15-39`; `backend/app/core/security.py:27-38` | Without `SECRET_KEY`, each settings lookup previously generated a different signing key. | A deployment could issue tokens that fail validation at the next settings lookup. | Settings are cached; production startup now requires a unique explicit key of at least 32 characters. Regression tests were added. | Fixed in code; tests not run |

No Critical finding was confirmed. Code fixes were applied after the initial review. Runtime verification is incomplete, and production data/configuration were not inspected, so the release verdict remains **BLOCKED**.

## API route inventory

All paths below are mounted under `/api`. “Strict schema” means a Pydantic `StrictBase` model that forbids unknown fields; referenced body schemas provide field-level bounds unless noted. Routes with no request body have no body schema. Text query parameters are generally not length-bounded in the route declaration.

### Authentication (`backend/app/routers/auth.py`)

| Method and path | Auth / role | Owner check | Input validation |
|---|---|---|---|
| `POST /auth/register` | Public | Creates current user | `RegisterRequest`; password/email/name bounds; nested profile is an unrestricted dict |
| `POST /auth/login` | Public | N/A | `LoginRequest`; per-process IP rate limit |
| `POST /auth/logout` | Authenticated | Current user only | No body |
| `GET /auth/me` | Authenticated | Current user only | No body |
| `POST /auth/change-password` | Authenticated | Current user only | `ChangePasswordRequest` |
| `PUT /auth/notification-prefs` | Authenticated | Current user only | `NotificationPrefsRequest` |

JWT decoding checks the subject, generation, expiry, user existence, and active state (`backend/app/core/deps.py:10-39`). Cookies are HttpOnly and SameSite=Lax, and Secure when `APP_ENV=production` (`backend/app/core/security.py:43-59`).

### Profiles (`backend/app/routers/profiles.py`)

| Method and path | Auth / role | Owner check | Input validation |
|---|---|---|---|
| `GET /brands/me`, `PUT /brands/me` | Brand | Current user’s profile | `BrandProfileUpdate` on PUT; bounded fields and HTTP(S)-URL validation |
| `GET /brands/{brand_id}` | Public | No private contact fields serialized | Integer path ID |
| `GET /creators/me`, `PUT /creators/me` | Creator | Current user’s profile | `CreatorProfileUpdate` on PUT; bounded metrics/arrays and HTTP(S)-URL validation |
| `GET /creators`, `GET /creators/{creator_id}` | Public; optional user context | Public serializer; private fields omitted | Typed filters and bounded pagination; several free-text query parameters are unbounded |

### Campaigns (`backend/app/routers/campaigns.py`)

| Method and path | Auth / role | Owner check | Input validation |
|---|---|---|---|
| `POST /campaigns` | Brand | New campaign belongs to current user | `CampaignCreateUpdate`; bounded fields, dates, deliverables, and enums |
| `GET /campaigns/mine` | Brand | Filtered to current user | Optional status string |
| `GET /campaigns` | Public; optional user context | Only published, or published/closed when requested | Typed filters; page and page size bounded |
| `GET /campaigns/{campaign_id}` | Public; optional user context | Drafts are returned only to owning brand | Integer path ID |
| `PUT /campaigns/{campaign_id}`, `POST /campaigns/{campaign_id}/publish`, `POST /campaigns/{campaign_id}/close`, `GET /campaigns/{campaign_id}/matches` | Brand | Explicit campaign owner check | `CampaignCreateUpdate` on PUT; other actions have no body |

### Applications, proposals, invitations, saved items (`backend/app/routers/applications.py`)

| Method and path | Auth / role | Owner check | Input validation |
|---|---|---|---|
| `POST /campaigns/{campaign_id}/apply` | Creator | Application uses current creator; campaign must be published | `ApplyCampaignRequest`; bounded text, amounts, and links |
| `GET /applications/mine` | Creator | Current creator only | No body |
| `GET /applications/brand` | Brand | Results restricted to current brand’s campaign IDs | Optional status and integer campaign ID |
| `GET /campaigns/{campaign_id}/applications` | Brand | Explicit campaign owner check | Integer path ID |
| `POST /applications/{application_id}/shortlist`, `POST /applications/{application_id}/accept` | Brand | Shared helper verifies application’s campaign belongs to current brand | `AcceptApplicationRequest` on accept; no body on shortlist |
| `POST /applications/{application_id}/reject` | Brand | Shared helper verifies campaign owner | `RejectApplicationRequest` |
| `POST /applications/{application_id}/withdraw` | Creator | Explicit application creator check | No body |
| `GET /applications/{application_id}/proposals`, `POST /applications/{application_id}/proposals` | Authenticated | Current user must be application creator or owning brand | `ProposalCreateRequest` on POST |
| `POST /proposals/{proposal_id}/accept`, `POST /proposals/{proposal_id}/decline` | Authenticated | Current user must be a party; own proposals cannot be accepted/declined | No body |
| `POST /invitations` | Brand | Explicit campaign owner check; target must be a creator | `InvitationCreateRequest` |
| `GET /invitations/mine`, `POST /invitations/{invitation_id}/accept`, `POST /invitations/{invitation_id}/decline` | Creator | Invitation list/action restricted to current creator | No body |
| `GET /shortlist`, `POST /shortlist`, `DELETE /shortlist` | Brand | Saved rows filtered/deleted by current brand | `ShortlistRequest` on POST; integer creator ID on DELETE |
| `GET /saved-campaigns`, `POST /saved-campaigns`, `DELETE /saved-campaigns` | Creator | Rows are current-user scoped; save/listing now enforce creator-visible campaign status | `SavedCampaignRequest` on POST; integer campaign ID on DELETE |

### Collaboration workspace (`backend/app/routers/collaborations.py`)

| Method and path | Auth / role | Owner check | Input validation |
|---|---|---|---|
| `GET /collaborations`, `GET /collaborations/{collab_id}` | Authenticated | List and detail restricted to brand/creator participants | Optional status and integer ID |
| `POST /collaborations/{collab_id}/transition`, `GET /collaborations/{collab_id}/activity`, `GET /collaborations/{collab_id}/deliverables`, `GET /collaborations/{collab_id}/references`, `GET /collaborations/{collab_id}/submissions`, `GET /collaborations/{collab_id}/payments`, `GET /collaborations/{collab_id}/payment-summary`, `GET /collaborations/{collab_id}/metrics`, `GET /collaborations/{collab_id}/messages` | Authenticated | Participant check on collaboration | `TransitionRequest` on transition; otherwise no body |
| `POST /collaborations/{collab_id}/deliverables` | Brand | Participant check also requires the matching brand | `DeliverableCreateUpdate` |
| `PUT /collaborations/{collab_id}/deliverables/{deliverable_id}` | Authenticated | Participant and deliverable-to-collaboration checks; server requires brand for approval | `DeliverableCreateUpdate` |
| `POST /collaborations/{collab_id}/references` | Brand | Participant check | `ReferenceCreateRequest`; HTTP(S)-URL validation |
| `POST /collaborations/{collab_id}/submissions` | Creator | Participant check; collaboration state checked | `SubmissionCreateRequest`; base64 size issue in F-05 |
| `GET /submissions/{submission_id}/file` | Authenticated | File’s collaboration participant check | Integer submission ID |
| `POST /submissions/{submission_id}/approve`, `POST /submissions/{submission_id}/request-revision`, `POST /submissions/{submission_id}/reject` | Brand | Participant check; submitted-state check | `SubmissionReviewRequest` |
| `POST /submissions/{submission_id}/comments` | Authenticated | Participant check | `SubmissionCommentRequest` |
| `POST /collaborations/{collab_id}/publish-record` | Authenticated | Participant check; workflow transition table applies | `PublishRecordRequest` |
| `POST /collaborations/{collab_id}/payments` | Brand | Participant check | `PaymentCreateRequest` |
| `PUT /payments/{payment_id}` | Authenticated | Payment’s collaboration participant check; creator cannot set paid date/reference | `PaymentUpdateRequest` |
| `GET /payments/overview` | Authenticated | Results scoped to current user’s collaborations | No body |
| `POST /collaborations/{collab_id}/metrics`, `PUT /metrics/{metric_id}` | Authenticated | Collaboration participant check; metric update checks collaboration | `MetricCreateUpdateRequest` |
| `POST /collaborations/{collab_id}/messages` | Authenticated | Participant check | `MessageCreateRequest` |

### Dashboard, notifications, analytics, and AI (`backend/app/routers/analytics_ai_meta.py`)

| Method and path | Auth / role | Owner check | Input validation |
|---|---|---|---|
| `GET /health`, `GET /meta/categories`, `GET /ai/status` | Public | N/A | No body |
| `GET /dashboard/brand`, `GET /analytics/brand` | Brand | Dashboard/analytics use current brand ID | Analytics dates are strings; campaign ID is integer |
| `GET /dashboard/creator`, `GET /analytics/creator` | Creator | Dashboard/analytics use current creator ID | Analytics dates are strings; campaign ID is integer |
| `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/read-all` | Authenticated | Current user’s notifications | No body |
| `POST /notifications/{notification_id}/read` | Authenticated | Explicit notification owner check | Integer path ID |
| `POST /ai/campaign-brief` | Brand | Current brand role | `AICampaignBriefRequest`; bounded fields |
| `POST /ai/match-creators` | Brand | Supplied campaign ID must belong to current brand | `AIMatchCreatorsRequest` |
| `POST /ai/creator-studio`, `POST /ai/video-analyze` | Creator | Current role | `AICreatorStudioRequest`, `AIVideoAnalyzeRequest` |
| `GET /ai/creator-notes`, `POST /ai/creator-notes`, `DELETE /ai/creator-notes/{note_id}` | Creator | Note queries/mutations scoped to current creator | `CreatorNoteCreateRequest` on POST |
| `POST /ai/insights`, `POST /ai/assistant` | Authenticated | Service receives current user | `AIAssistantRequest` on assistant |

## Manual checklist

| Area | Result | Evidence / notes |
|---|---|---|
| Authentication and password storage | PASS in code; tests NOT RUN | JWT expiry/generation and active-user checks in `backend/app/core/deps.py:10-39`; Argon2 and HttpOnly cookie in `backend/app/core/security.py:14-59`; settings-key fix F-06 |
| Authorization and ownership | FIXES APPLIED; tests NOT RUN | F-01, F-03, and F-04 were corrected in source; production data still needs review for seeded sample accounts |
| Input validation | PARTIAL | Strict Pydantic schemas and bounded domain fields in `backend/app/schemas/api_schemas.py`; request-body and encoded-upload caps added (F-05); registration profile remains a generic dict |
| SQL injection | PASS by source review | Reviewed data queries use SQLAlchemy ORM filters; no raw SQL execution was identified in reviewed routes |
| XSS | PARTIAL | React rendering is used; no direct HTML injection API was identified in reviewed source. Stored-XSS runtime tests were not run |
| CSRF/CORS | PASS in code; deployment NOT CHECKED | Explicit origin allowlist and state-changing origin/referer checks in `backend/app/main.py:12-17,61-76`; cookies are SameSite=Lax. Actual production origins are unknown |
| Rate limiting | PARTIAL | In-process limits exist for registration, login, and selected AI endpoints (`backend/app/core/security.py:61-71`); no distributed/account-based limit or stress test was verified |
| Upload handling | FIX APPLIED; tests NOT RUN | Request-body cap and pre-decode encoded-size check added; extension allowlist and participant-checked download remain |
| Error handling | PARTIAL | Validation and conflict handlers return shaped errors in `backend/app/main.py:25-45`; runtime stack-trace behavior was not tested |
| Security headers | PARTIAL | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and production HSTS set in `backend/app/main.py:48-58`; CSP and deployed proxy headers were not verified |
| Secrets in source/history/client bundle | NOT CHECKED | Runtime `.env` files were not read. Git history and production bundle could not be inspected because command execution was unavailable. Frontend no longer embeds demo credentials; the development-only health response supplies them only when enabled |
| Dependencies | NOT CHECKED | The supplied audit script was not present in the repository’s `scripts/` directory. Dependency audit could not be run; frontend uses `pnpm-lock.yaml`, backend uses `requirements.txt` |
| Abuse behavior tests | NOT CHECKED | No live/staging requests were sent. The available VS Code test runner has no registered test controller; shell startup was blocked by sandbox local-network restrictions |

## Release gate

| Gate | Result | Evidence |
|---|---|---|
| No open Critical or High findings | **NOT VERIFIED** | F-01 and F-02 code fixes are applied, but tests and production database checks remain outstanding |
| No secrets in Git history or client bundle | **NOT CHECKED** | Git/history and production bundle scan unavailable |
| `npm audit --omit=dev --audit-level=high` / backend dependency audit | **NOT CHECKED** | Scan not run; this project uses pnpm lockfile for frontend and Python requirements for backend |
| Every private route enforces auth and ownership | **NOT VERIFIED** | F-01, F-03, and F-04 fixes are applied; runtime authorization tests were not run |
| Production mode, HTTPS, exact CORS origins, separate secrets/database | **NOT CHECKED** | Example config is not evidence of deployed settings; actual deployment environment was not inspected |
| Lint, tests, and production build | **NOT CHECKED** | VS Code test discovery unavailable; sandbox could not start shell commands |
| Database backup and rollback plan | **NOT EVIDENCED** | No backup/rollback plan was found in the inspected README or development-status documentation |

**Remediation follow-up:** All six findings have code changes and focused regression tests. VS Code has no registered test controller, and shell commands could not start because of the sandbox’s local-network restriction; therefore no tests, dependency scans, or production build are reported as passing.

**Release decision:** **BLOCKED** until the fixes are verified, production configuration and data are checked, required scans/tests/builds pass, and backup/rollback evidence is supplied.
