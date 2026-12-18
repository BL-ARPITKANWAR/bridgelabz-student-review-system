# BridgeLabz Student Review System — Frontend Implementation Plan

Status: **Implemented** (this repository is the frontend). Backend: `omhpatil/student-review-system-api` (FastAPI).

> **Update — production backend bundled:** a repaired, Render-ready copy of
> the backend now lives in [`backend/`](./backend) (clean reviews path,
> authenticated student routes, PostgreSQL `DATABASE_URL`, first-admin
> bootstrap) with a `render.yaml` blueprint at the repo root. See
> [`DEPLOY_RENDER.md`](./DEPLOY_RENDER.md) to deploy and
> [`VERIFICATION.md`](./VERIFICATION.md) for the problem-statement audit.
> The frontend's `backend-paths.ts` now targets the fixed clean paths.

## 1. What was verified in the backend (not assumed)

Backend stack: FastAPI + SQLAlchemy + MySQL, JWT (HS256, 30 min expiry by default),
Argon2 passwords. Roles (created by `scripts/create_user.py`): `MAIN_MENTOR`, `SUB_MENTOR`, `PH`, `OTHERS`.

| Frontend feature | Backend endpoint | Auth | Notes |
| --- | --- | --- | --- |
| Login | `POST /api/v1/auth/login` | – | **Form-urlencoded** (`OAuth2PasswordRequestForm`: `username`=email, `password`), not JSON |
| Current user | `GET /api/v1/auth/me` | Bearer | Returns `id, name, email, role, is_active` |
| List students | `GET /api/v1/students?skip&limit(≤100)&search` | none ⚠️ | `search` matches name only; returns bare array, no total count |
| Get student | `GET /api/v1/students/{id}` | none ⚠️ | |
| Create student | `POST /api/v1/students` | none ⚠️ | `name` 2–100, `batch` ≤50, `technology` ≤100 |
| Update student | `PATCH /api/v1/students/{id}` | none ⚠️ | Empty body → 400; `name: null` → 422 |
| Student active toggle | `PATCH /api/v1/students/{id}/status` | none ⚠️ | Body `{is_active: bool}` |
| Create review | `POST /api/v1/reviews` *(see bug #2)* | Bearer | Reviewer = current user; must contain ratings and/or comments |
| All reviews | `GET /api/v1/reviews` *(see bug #2)* | Bearer | No pagination; ordered `review_date desc` |
| Reviews by student | `GET /api/v1/reviews/student/{id}` | Bearer | 404 if student missing |
| Review by id | `GET /api/v1/reviews/{id}` | Bearer | |
| Update review | `PATCH /api/v1/reviews/{id}` | Bearer, **own reviews only** | 403 otherwise |
| Delete review | `DELETE /api/v1/reviews/{id}` | Bearer, **own reviews only** | 204 No Content |
| Health | `GET /`, `GET /health`, `GET /health/db` | – | Used by Profile page status card |

Business rules the UI mirrors exactly:

- **Only `MAIN_MENTOR` / `SUB_MENTOR` may submit/change `ratings`** (`403 "Your role is not allowed to submit ratings."`).
  `PH` / `OTHERS` are comment-only. The UI hides rating inputs for them and still handles a stray 403 gracefully.
- **Only the original reviewer** (`reviewer_id == me.id`) can edit/delete a review. UI shows actions only then.
- A review must contain ratings, comments, or both (create + post-PATCH validation) → client-side validation mirrors this.
- `ratings` / `comments` are **free-form JSON dicts** — no server schema for keys. The frontend defines the
  canonical evaluation parameters (§4) *and* renders/preserves unknown legacy keys so old data is never lost/mangled.

### Backend defects found (frontend works around them; backend fixes recommended in §9)

1. **No CORS middleware** — any browser-direct call from the Next.js origin would be blocked.
2. **Duplicated reviews prefix** — `main.py` mounts the reviews router at `/api/v1/reviews` *and* the router
   itself has `prefix="/api/v1/reviews"`, so the real path is `/api/v1/reviews/api/v1/reviews/...`.
3. Students CRUD is **unauthenticated**; review responses carry only `student_id` / `reviewer_id`
   (no names); no `total` on student list; no pagination on all-reviews; no refresh-token endpoint.

## 2. Architecture (how the frontend solves the defects without backend changes)

```
Browser (client components)
   │  fetch('/api/backend/v1/...')          fetch('/api/auth/login')  (JSON from our form)
   ▼                                          ▼
Next.js Route Handlers (BFF / proxy)  ──►  reads httpOnly cookie, forwards as Bearer,
   │                                       form-encodes login, sets/clears cookie
   │  clean path translation: v1/reviews/* ─► v1/reviews/v1/reviews/*   (bug #2 workaround)
   ▼
FastAPI backend  (BACKEND_URL, server-only env, default http://127.0.0.1:8000)
   ▲
Server Components ── direct server-side fetch (`src/lib/server-api.ts`) with the same cookie token.
                    No browser→backend calls ⇒ CORS (bug #1) is irrelevant.
```

- **Auth storage:** JWT lives only in an `httpOnly`, `SameSite=Lax` cookie (`srs_access_token`,
  30 min to match backend expiry). Client JS never sees the token ⇒ XSS cannot steal it.
- **Protected layout** re-validates the token via `GET /auth/me` on every navigation (server-side);
  missing/expired token → `/login?reason=session-expired`; backend unreachable → explicit
  "service unavailable" screen with retry + logout (no redirect loop).
- **One translation point** for the duplicated reviews path: `src/lib/backend-paths.ts`, used by both
  the BFF proxy and server fetches. If the backend bug is fixed, change that one function (or set
  `NEXT_PUBLIC_…`—no, just the function) and delete the special case.

## 3. Routes

| Route | Purpose | Data |
| --- | --- | --- |
| `/` | Redirect to `/dashboard` or `/login` | cookie presence |
| `/login` | BridgeLabz sign-in (`?reason=&next=`) | `POST /api/auth/login` → BFF |
| `/dashboard` | Stats: total/active students, reviews, reviews this month, avg rating, parameter averages, recent reviews, students with no reviews | students (looped pages) + all reviews |
| `/students` | Search (debounced, `?q=&page=`) + paginated table + Add student | `GET /students?search&skip&limit` (limit+1 trick for has-next, since no total) |
| `/students/new` | Create form | `POST /students` |
| `/students/[id]` | Profile + review history timeline + stats | student + reviews-by-student |
| `/students/[id]/edit` | Edit form | `PATCH /students/{id}` |
| `/reviews` | All reviews, client-side filter by student/review text | all reviews + student-name map |
| `/reviews/new?studentId=` | New review (prefilled/locked student when given) | `POST /reviews` |
| `/reviews/[id]` | Detail: rating bars, comments, edit/delete (own only) | review + student |
| `/reviews/[id]/edit` | Edit review (student locked — backend cannot change it) | `PATCH /reviews/{id}` |
| `/profile` | Account, role permissions matrix, backend health | `/auth/me`, `GET /health` |

## 4. Evaluation form definition (`src/lib/evaluation-schema.ts`)

Ratings (1–5, canonical keys stored in JSON):

`technical_knowledge`, `practical_coding`, `problem_solving`, `code_quality`, `communication`, `confidence`

Comment sections: `technical_feedback`, `strengths`, `areas_for_improvement`, `soft_skills_feedback`, `additional_comments`.

Unknown keys already present in a review are preserved on edit and rendered generically
("Additional ratings/comments") with humanised labels — never dropped.

## 5. Design system — light, professional, BridgeLabz-internal

- **Theme:** light only. Page `#f8fafc`, white cards, `slate-200` borders, slate text.
  Primary: BridgeLabz-style deep blue (`#1e40af`/`blue-800`→`blue-700` accents), amber accent sparingly,
  emerald/amber/rose for status. No dark-mode flipping (internal tool, per requirement).
- Inter font, Tailwind v4 tokens in `src/app/globals.css`, consistent `Card`, `Badge`, `Field`, button,
  table, skeleton, empty-state and alert primitives (`src/components/ui.tsx`).
- Lucide icons everywhere (no emojis), initials avatars, star ratings with numeric labels (a11y).

## 6. Error boundaries & failure handling (BridgeLabz-internal hardening)

| Layer | Mechanism |
| --- | --- |
| Root layout failure | `src/app/global-error.tsx` (own `<html>/<body>`, digest shown, no stack trace, links to dashboard/login) |
| Route segment errors | `src/app/error.tsx` (`reset()` retry) + shared fallback UI (`app-error.tsx`) |
| Client render errors anywhere in protected area | Class `ErrorBoundary` (`src/components/error-boundary.tsx`) wrapping protected children, with reload/home actions |
| Unknown URLs | `src/app/not-found.tsx` |
| Slow navigation | `loading.tsx` skeletons (root + protected) |
| API errors | Normalised `ApiError` (`src/lib/api-errors.ts`): FastAPI `detail` string **and** 422 array shape → message + per-field errors; form summary + field errors + toast |
| Session expiry mid-use | BFF clears cookie on backend 401; client API redirects to `/login?reason=session-expired` |
| Backend down | Explicit "service unavailable" panels (server pages catch network/503 → retry), Profile health card |
| Destructive actions | Confirm dialogs (delete review) / explicit activate-deactivate confirmation with reason text |
| Logging | `src/lib/logger.ts` — structured `console.error` with context; no tokens/passwords ever logged; users never see stack traces |

## 7. Folder structure

```
src/
  app/
    (protected)/{layout,dashboard,students,reviews,profile}/…
    api/{auth/{login,logout,me},backend/[...path]}/route.ts   ← BFF proxy
    login/  error.tsx  global-error.tsx  not-found.tsx  loading.tsx  layout.tsx  globals.css
  lib/  types.ts  backend-paths.ts  server-api.ts  client-api.ts  api-errors.ts
        evaluation-schema.ts  format.ts  logger.ts  auth-cookie.ts
  components/  app-shell.tsx  ui.tsx  error-boundary.tsx  app-error.tsx  rating-display.tsx
               review-form.tsx  student-form.tsx  confirm-dialog.tsx  toast.tsx  …
```

## 8. Runbook

```bash
# 1) Backend (separate repo): create users via scripts/create_user.py, then:
uvicorn app.main:app --reload --port 8000
# 2) Frontend (this repo):
cp .env.example .env.local   # BACKEND_URL=http://127.0.0.1:8000
npm install
npm run dev                  # http://localhost:3000
```

Verify: `npm run lint && npx tsc --noEmit && npm run build`.

## 9. Recommended backend fixes (do these, then simplify the frontend workarounds)

1. Remove the duplicate prefix in `app/main.py` (`prefix="/api/v1/reviews"` on `include_router`)
   → then delete the translation in `src/lib/backend-paths.ts`.
2. Add CORS middleware for the deployed frontend origin (only needed if anything ever calls the API browser-direct).
3. Add auth (`Depends(get_current_active_user)`) to student routes.
4. Enrich `StudentReviewResponse` with `student_name`, `batch`, `reviewer_name`, `reviewer_role`
   (frontend currently joins student names client-side and shows `Reviewer #id`).
5. Add `total` to student list response and pagination to all-reviews; consider a typed
   ratings/comments schema so keys are validated server-side.
6. Add a refresh-token endpoint (current access token dies after 30 min with no renewal path).
