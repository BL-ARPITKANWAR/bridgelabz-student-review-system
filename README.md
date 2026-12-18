# BridgeLabz Student Review System — Frontend

Next.js (App Router, TypeScript, Tailwind CSS v4) frontend for the BridgeLabz
internal **Student Review System**, integrated with the FastAPI backend
[`omhpatil/student-review-system-api`](https://github.com/omhpatil/student-review-system-api).

See **[IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)** for the full plan:
verified API contract, architecture (BFF proxy + httpOnly JWT cookie), design
system, role matrix, error-boundary strategy, and recommended backend fixes.

## Features

- **Authentication** — BridgeLabz mentor/reviewer sign-in. JWT is kept only in
  an httpOnly cookie by the Next.js BFF (`/api/auth/login|logout|me`); the
  browser never sees the token. Sessions expire with the backend token (30 min).
- **Dashboard** — student/review totals, overall mentor-rating average,
  per-parameter averages, recent reviews, students awaiting a first review.
- **Students** — server-side name search (debounced), pagination, create/edit,
  activate/deactivate (with confirmation), profile pages with review history.
- **Reviews** — all-reviews register with filtering, review detail pages with
  rating bars and feedback sections, create/edit/delete forms.
- **Role-aware UI** — only `MAIN_MENTOR`/`SUB_MENTOR` see rating inputs
  (`PH`/`OTHERS` are comment-only); edit/delete shown only on your own reviews.
- **Light professional theme** — white cards on slate, BridgeLabz blue primary,
  Lucide icons, Inter font. Internal-tool only (noindex).
- **Error handling everywhere** — `error.tsx` + `global-error.tsx` route
  boundaries, a client `ErrorBoundary`, 404 page, loading skeletons,
  normalised FastAPI error parsing (including 422 field errors), graceful
  “service unavailable” states when the backend is down, toasts and confirm
  dialogs for destructive actions.

## Getting started

Prerequisites: Node.js 20+, the backend running (below).

```bash
# 1) Backend (separate clone)
git clone https://github.com/omhpatil/student-review-system-api.git
cd student-review-system-api
# configure .env (DB_* and JWT_SECRET_KEY), create at least one user:
#   python scripts/create_user.py
uvicorn app.main:app --reload --port 8000

# 2) Frontend (this repo)
npm install
cp .env.example .env.local   # BACKEND_URL=http://127.0.0.1:8000
npm run dev                  # http://localhost:3000
```

Sign in with a user created by the backend’s `scripts/create_user.py`
(roles: `MAIN_MENTOR`, `SUB_MENTOR`, `PH`, `OTHERS`).

## Scripts

```bash
npm run dev     # development server
npm run build   # production build
npm run start   # production server
npm run lint    # ESLint
npx tsc --noEmit
```

## How integration works

```
Browser ──► /api/backend/v1/... (Next route handlers) ──► FastAPI
        └─► /api/auth/login|logout|me ──────────────────► FastAPI
Server Components ───────────── direct server fetch ────► FastAPI
```

- The BFF injects `Authorization: Bearer …` from the httpOnly cookie, so the
  backend needs **no CORS middleware** for this frontend.
- One backend defect is worked around server-side: the reviews router is
  double-prefixed (`/api/v1/reviews/api/v1/reviews/...`). Translation lives in
  `src/lib/backend-paths.ts` — fix the backend prefix and simplify that file.
- `ratings`/`comments` are free-form JSON on the backend. The frontend owns
  the canonical template (6 rating parameters, 5 comment sections in
  `src/lib/evaluation-schema.ts`) and preserves/renders unknown legacy keys.

## Project structure

```
src/
  app/
    (protected)/dashboard|students|reviews|profile   ← authenticated pages
    api/auth, api/backend/[...path]                  ← BFF route handlers
    login/  error.tsx  global-error.tsx  not-found.tsx  loading.tsx
  components/  app-shell, ui, forms, rating display, error boundaries, toast…
  lib/         types, client-api, server-api, backend-paths, api-errors,
               evaluation-schema, format, logger, auth-cookie, server-session
```
