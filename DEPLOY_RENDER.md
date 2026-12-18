# Deploying the backend on Render + integrating the frontend

## ✅ Live deployment (done 2026-12-18)

| Item | Value |
| --- | --- |
| Backend URL | **https://student-review-api.onrender.com** |
| Health | `/health` → `{"status":"UP"}`, `/health/db` → successful (PostgreSQL connected) |
| GitHub repo | `BL-ARPITKANWAR/bridgelabz-student-review-system` (branch `main`) |
| Render service | `student-review-api` (`srv-dcie1qdbedkc73eii81g`), Blueprint `student-review-system` |
| Database | `student-review-db` — PostgreSQL 18, Available |
| Admin user | `arpit.kanwar@quarkifi.com` (MAIN_MENTOR) — created via `INITIAL_ADMIN_*` bootstrap; **password env var removed after first deploy** (credentials kept locally in `.env.deploy.local`, git-ignored) |
| Frontend integration | Local `.env.local` now sets `BACKEND_URL=https://student-review-api.onrender.com`; verified end-to-end (login → dashboard → student consolidated analysis) |
| Test data | Verification students created during smoke tests were **permanently deleted** via the backend (`DELETE /api/v1/students/{id}`, cascades reviews) |
| Accounts | **Fresh start:** all previous user accounts were removed (`DELETE /api/v1/auth/users/{id}`). Self-service sign-up is live at `/signup` — the first person to register should choose **Main Mentor**. See `USER_GUIDE.md` |
| Frontend URL | **https://student-review-frontend.onrender.com** (Next.js web service `student-review-frontend`, Blueprint-managed, commit `5d75a47`+) |
| Frontend build note | Render builds with `NODE_ENV=production`, so the build command uses `npm install --include=dev` (Tailwind/PostCSS are devDependencies) |
| Load test (2026-12-18) | 370 requests against live backend + frontend, 0 errors (up to 40 concurrent); p95 ≈ 1.2–2.5s on the free tier |

Verified live: form login, `/auth/me`, unauthenticated students → 401,
student create, mentor review create via clean `/api/v1/reviews`, and the
full Next.js frontend against this backend.

The production backend lives in [`backend/`](./backend) (FastAPI + PostgreSQL).
It already includes the production fixes: clean `/api/v1/reviews` path,
authenticated student routes, CORS from `FRONTEND_ORIGIN`, `DATABASE_URL`
(PostgreSQL) support, table auto-create on startup, and first-admin bootstrap.
`render.yaml` at the repo root is a Render Blueprint that provisions the
PostgreSQL database **and** the web service together.

> **Why not MySQL?** Render's managed databases are PostgreSQL. The backend
> accepts a standard `DATABASE_URL`, so it runs unchanged on Render Postgres
> (local development can still use MySQL via the `DB_*` settings).

## 1. Put this repo on GitHub

From this folder (`CODE/`), initialise/push to **your** GitHub repository, e.g.:

```bash
git init
git add .
git commit -m "Student Review System: Next.js frontend + production backend"
git remote add origin <your-github-repo-url>
git push -u origin main
```

Deploy **this** code — do not deploy the old `student-review-system-api`
revision (doubled reviews path, unauthenticated students, MySQL-only).

## 2. Create the Render Blueprint

1. Sign in at [render.com](https://dashboard.render.com) → **New + → Blueprint**.
2. Select the GitHub repo from step 1 → **Apply**. Render reads `render.yaml`
   and creates:
   - PostgreSQL database `student-review-db`
   - Web service `student-review-api` (root dir `backend/`, auto health check on `/health`)
3. Before the first deploy finishes, set the prompted env vars on the service:
   - `INITIAL_ADMIN_NAME` — e.g. `BridgeLabz Admin`
   - `INITIAL_ADMIN_EMAIL` — your real admin email (must be a real domain)
   - `INITIAL_ADMIN_PASSWORD` — minimum 12 characters
   - `FRONTEND_ORIGIN` — your frontend URL, once known (optional; see §5)
4. Wait for the deploy to go **Live**, then verify:
   - `https://<your-service>.onrender.com/health` → `{"status":"UP"}`
   - `https://<your-service>.onrender.com/health/db` → connection successful
   - Open `https://<your-service>.onrender.com/docs` and log in via
     `POST /api/v1/auth/login` with the bootstrap admin.

## 3. After first login: lock down + add real users

1. **Remove `INITIAL_ADMIN_PASSWORD`** (and ideally the other `INITIAL_*`
   vars except role) from the service env and redeploy. The admin user
   already exists in the database; the vars only matter for first boot.
2. Create the remaining BridgeLabz users (Main Mentors, Sub Mentors, PH,
   Others). Either:
   - locally, with the database URL from Render (**Databases → student-review-db →
     External Database URL**):
     `DATABASE_URL='<external-url>' python scripts/create_user.py` (in `backend/`), or
   - temporarily set `INITIAL_ADMIN_*` to another person and redeploy (one user per deploy).

## 4. Plan caveats (important)

- **Free PostgreSQL expires ~30 days after creation** (Render policy). For a
  system that must retain student history, upgrade `student-review-db` to a
  paid plan (Starter ≈ US$6/mo) in the blueprint/dashboard before it expires.
- **Free web service sleeps** after ~15 min idle; the first request then takes
  ~1 minute to wake. The frontend shows a graceful “service unavailable,
  retry” state during this. Paid plans remove the sleep.

## 5. Integrate the frontend with the deployed backend

The frontend talks to the backend **only from its server** (BFF proxy +
Server Components), so set one server env var wherever the Next.js app is
hosted (Render web service, Vercel, etc.) and redeploy it — no code change,
no CORS dependency:

```bash
BACKEND_URL=https://<your-service>.onrender.com
# production cookie is Secure by default; only set this on plain-HTTP hosts:
# AUTH_COOKIE_SECURE=false
```

Smoke test after redeploy: sign in → Dashboard loads students/reviews →
create a student → submit a mentor review with ratings → sign out and sign
in as a `PH` user and confirm ratings are disabled/comment-only.

## 6. Data consistency / multi-user behaviour

- Single source of truth: every user of the deployed system reads/writes the
  same PostgreSQL database via the same API. The Next.js layer never caches
  API data (`no-store` fetches + `Cache-Control: no-store` proxy), and forms
  refresh the page from the server after each mutation, so multiple mentors
  working at the same time immediately see each other's committed changes on
  their next navigation — no Excel-style copies to reconcile.
- Reviews are individual rows owned by their reviewer; ownership edit/delete
  is enforced by the backend, so parallel reviewers cannot overwrite each
  other's submissions. Simultaneous edits of the *same student record* by two
  users are last-write-wins (no optimistic locking in the API today — see
  `VERIFICATION.md` limitations).
