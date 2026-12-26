# AGENTS.md

## Project purpose
Atlas is a web calendar for students to track schoolwork (assignments, homework, tests) in a familiar Google Calendar-style interface. Core product behavior/scope is defined in `PRODUCT.md` and `PRD.md`; visual system guidance is in `DESIGN.md`.

Current shipped-ish capabilities in code:
- Landing page with interactive sample calendar preview (local-only).
- Clerk authentication (sign in/up UI via `@clerk/react`).
- Authenticated calendar workspace that syncs with the Atlas backend.
- Event creation + event/reminder read via backend API + Prisma ORM on PostgreSQL.
- Multiple reminder rows per event (stored/displayed). **No reminder delivery/email/cron is implemented.**

## Repo layout
- `src/` — Frontend (React 19 + TypeScript + Vite, plain CSS).
  - `main.tsx` — app entry; mounts `ClerkProvider` with `VITE_CLERK_PUBLISHABLE_KEY`.
  - `App.tsx` — top-level view switch (landing / sign-in / sign-up / authenticated app).
  - `auth/` — `SignInPage.tsx` (Clerk UI), `AuthGuard.tsx`.
  - `components/page/` — `LandingPage.tsx` (marketing + local preview), `CalendarPage.tsx` (real app state + backend sync).
  - `components/` — calendar UI split into `header/`, `sidebar/`, `grid/`, `modal/`.
  - `lib/api.ts` — small fetch wrapper (`credentials: 'include'`, JSON, `VITE_RENDER_API_URL`).
  - `lib/atlasApi.ts` — frontend-to-backend API calls + API<->UI mapping.
  - `dateUtils.ts`, `types.ts`, `sampleData.ts`, `index.css`, `App.css`.
- `backend/` — Express 5 REST API (TypeScript source in `backend/src`, compiled JS in `backend/dist`).
  - `server.js` — runtime entry; loads dotenv and starts compiled `dist/server.js`.
  - `src/server.ts` — Express app, CORS, JSON/cookies, route mounting.
  - `src/config/` — `env.ts` (required env parsing), `clerk.ts`.
  - `src/prisma/` — Prisma ORM contract/runtime/artifacts; `db.ts` exports `db.orm`.
  - `src/routes/` — `auth.ts`, `eventHandler.ts`.
  - `src/middleware/authenticate.ts` — cookie-based session auth.
  - `src/services/` — `authService.ts` (Clerk user -> PostgreSQL upsert/lookup), `eventService.ts` (event/reminder create/read).
  - `src/lib/` — session cookie helpers, Clerk token verification, HTTP helpers/errors/types.
- `prisma.config.ts` — root Prisma ORM configuration; uses `DATABASE_URL` and points to the backend contract/migrations.
- `backend/prisma/migrations/` — Prisma migration workspace; currently contains a reference and contract snapshot, not a proven baseline/apply workflow.
- `supabase/migrations/` — canonical SQL source for helper functions, triggers, grants, RLS policies, and RLS initplan behavior that the Prisma contract cannot represent.
- Root docs: `README.md`, `PRD.md`, `PRODUCT.md`, `DESIGN.md`, `Frontend-System-Design.md`, `Backend-System-Design.md`.

## How the pieces fit together

### Frontend auth + data flow
1. `src/main.tsx` wraps the app in `ClerkProvider`.
2. `src/App.tsx` uses Clerk `useAuth()`:
   - signed out: shows `LandingPage` or `SignInPage` (Clerk `<SignIn/>` / `<SignUp/>`).
   - signed in: renders `AuthGuard` + `CalendarPage`.
3. `CalendarPage` syncs on auth load/sign-in:
   - gets a Clerk session token via `getToken({ skipCache: true })` and registers `setSessionTokenProvider(() => getToken({ skipCache: true }))` in `src/lib/api.ts`.
   - calls `POST /api/auth/session` with `{ sessionToken }` (backend verifies the JWT and active Clerk session, upserts user, and sets access and refresh httpOnly cookies).
   - starts `sessionKeepAlive`, which calls `POST /api/auth/refresh` with `{ sessionToken }` from that provider before access expiry and when a visible tab wakes near expiry, rotating the refresh cookie and updating `atlas_session`.
   - calls `GET /api/events` and maps API events/reminders into UI `EventItem`s.
4. Creating an event in the modal calls `POST /api/events`; the returned event is added to local state.
5. Editing/deleting events is **local-only for now** (no backend update/delete endpoint). `CalendarPage` contains explicit TODO-like comments for this.
6. Logging out: frontend stops keep-alive and attempts `POST /api/auth/logout` when Clerk becomes signed out; backend revokes the presented refresh row and clears both cookies. Header also exposes Clerk `UserButton`.
7. Event Save is locked while a save request is in flight. A failed create leaves the modal open for an intentional retry.

### Backend auth + data flow
- Backend verifies Clerk session tokens with `@clerk/backend` (`verifyToken`) using `CLERK_SECRET_KEY` and optional authorized parties.
- `POST /api/auth/session`:
  - verifies Clerk token from request body and requires an active Clerk session with `sid` and `exp`,
  - fetches Clerk user and upserts into PostgreSQL `users` (`clerk_id`, `email`, `last_logged_in`) via `db.orm`,
  - creates a refresh-session row containing only the SHA-256 hash of a random opaque token,
  - stores the Clerk token and opaque refresh token in separate httpOnly cookies; refresh expiry is capped by Clerk session expiry.
- `POST /api/auth/refresh` requires an `Origin` in `ALLOWED_ORIGINS`, a non-empty `{ sessionToken }` in the JSON body (a fresh Clerk JWT from frontend `getToken({ skipCache: true })`), and the `atlas_refresh` cookie. Backend verifies the JWT with `authorizedParties`, requires `claims.sid` to match the refresh row's Clerk session ID, checks the live Clerk session, sets `atlas_session` to that verified token, and rotates the refresh token. Backend does **not** mint JWTs; confirmed inactive/expired sessions, reuse, or mismatches revoke the family, while transient Clerk API failures return `503` without family revocation.
- `POST /api/auth/logout` revokes the refresh row matched by the cookie hash and clears both cookies.
- `authenticate` middleware reads the cookie, verifies token, resolves the Atlas user row by `clerk_id`, and attaches `req.auth`.
- Protected routes (`/api/events*`, `/api/auth/me`) require the cookie-backed session.
- Auth and event/reminder reads/writes use Prisma ORM through `db.orm` over a direct PostgreSQL connection. Queries explicitly scope records by the authenticated user's internal ID (`createdBy = user.id`). The API connection does not currently configure database roles/claims for the RLS policies; do not treat those policies as protection for ORM API queries. SQL migrations remain canonical for database-side helper functions, triggers, grants, and RLS behavior.

### PostgreSQL model (contract plus SQL migrations)
- `users`: `id`, `clerk_id`, `email`, `created_at`, `last_logged_in`.
- `refresh_sessions`: user and Clerk session IDs, SHA-256 token hash, family ID, expiry, use/revocation timestamps, and replacement ID. The plaintext refresh token is never stored in PostgreSQL.
- `events`: `id`, `created_by`, `subject`, `color`, `created_at`, `active_time`, `event_title`.
- `reminders`: `id`, `event_id`, `created_by`, `reminder_due`, `created_at`, `subject`, `event_title`.
- Reminder inheritance/sync is enforced by DB triggers (`reminders` inherit event fields; event updates propagate to reminders).
- SQL migrations define RLS policies on the tables, including Clerk claim mapping via `private.atlas_current_user_id()` for events/reminders. API ORM queries use explicit user scoping; current connection role/claims are not configured to apply those policies to API access.

## Key files
- Frontend entry/shell: `src/main.tsx`, `src/App.tsx`, `src/components/page/CalendarPage.tsx`, `src/components/page/LandingPage.tsx`.
- Frontend API boundary: `src/lib/api.ts`, `src/lib/atlasApi.ts`.
- Session renewal lifecycle: `src/lib/sessionKeepAlive.ts`.
- Frontend domain model/utilities: `src/types.ts`, `src/dateUtils.ts`.
- Backend entry: `backend/server.js`, `backend/src/server.ts`.
- Backend config: `backend/src/config/env.ts`, `backend/src/config/clerk.ts`, `backend/src/prisma/db.ts`, `backend/src/prisma/contract.prisma`, root `prisma.config.ts`.
- Backend routes/middleware/services: `backend/src/routes/auth.ts`, `backend/src/routes/eventHandler.ts`, `backend/src/middleware/authenticate.ts`, `backend/src/services/authService.ts`, `backend/src/services/eventService.ts`.
- Refresh token service: `backend/src/services/refreshSessionService.ts`.
- SQL database behavior: `supabase/migrations/20261216153850_atlas_database_rls_and_indexes.sql`, `supabase/migrations/20261216153909_fix_users_rls_initplan.sql`.
- Refresh-session SQL artifact: `supabase/migrations/20261222170000_refresh_sessions.sql` (applied to the deployed PostgreSQL database; see migration caveat).

## Local development

### Frontend (repo root)
- Install: `npm install`
- Dev server: `npm run dev` (Vite)
- Build: `npm run build` (`tsc -b && vite build`)
- Lint: `npm run lint`
- Preview build: `npm run preview`

### Backend (`backend/`)
- Install: `cd backend && npm install`
- Build TS: `npm run build` (`tsc -p tsconfig.json`, outputs `dist/`)
- Start server: `npm start` (runs `node server.js`, which loads `dist/server.js`)
- Watch TS only: `npm run watch`
- `npm run dev` currently runs `npm run build && npm start && nodemon server.js` (builds, starts, then starts nodemon). Prefer running build/watch + start explicitly to avoid confusion.

Backend default port is `3000`. For local development, set `VITE_RENDER_API_URL` to `http://localhost:3000` and run a local backend. For deployed builds, set `VITE_RENDER_API_URL` to the Render web service base URL in the build environment before building; the frontend throws an error if this variable is missing or blank.

## Environment variables (names only, no secrets)
Do not read or commit `.env` files. Configure values locally/secretly.

### Frontend
- `VITE_CLERK_PUBLISHABLE_KEY` — required Clerk publishable key used by `ClerkProvider`.
- `VITE_RENDER_API_URL` — required Render **web service** base URL (e.g. `https://<service>.onrender.com`), not a Render deploy-hook URL. Vite inlines it at build time, so set it in the hosting/build environment before `npm run build` and redeploy after changing it. Use `http://localhost:3000` only for a local backend; trailing slash is trimmed.

### Backend
- `PORT` — required API port; Render supplies this for the web service.
- `NODE_ENV` — required; affects cookie security/sameSite and production behavior.
- `ALLOWED_ORIGINS` — required comma-separated CORS allowlist.
- `CLERK_SECRET_KEY` — required for Clerk token verification and user lookup.
- `CLERK_AUTHORIZED_PARTIES` — required comma-separated authorized parties for token verification.
- `DATABASE_URL` — required direct PostgreSQL connection URL used by Prisma ORM and Prisma config.
- `ATLAS_SESSION_COOKIE_NAME` — required cookie name.
- `ATLAS_SESSION_COOKIE_DOMAIN` — optional cookie domain; omitted by default for a host-only cookie.
- `ATLAS_REFRESH_COOKIE_NAME` — required refresh cookie name.
- `ATLAS_REFRESH_TTL_DAYS` — optional positive integer refresh TTL in days; defaults to 7.

## Conventions and pitfalls
- **No secrets in code/docs/logs.** Never paste real keys/tokens from `.env`.
- **Frontend/backend split:** frontend is root Vite app; backend is a separate Node/TS package under `backend/`.
- **API shape is small:** auth session create/refresh/me/logout and event list/create/get-by-id exist. Do not assume event update/delete endpoints exist.
- **Event edit/delete UI behavior:** `CalendarPage` currently applies edit/delete locally only; new event creation persists through backend.
- **Time format:** frontend sends ISO timestamps (`activeTime`, `reminderDue`) derived from local date+time inputs; backend validates ISO timestamps.
- **Reminder inheritance:** SQL trigger populates reminder inherited fields from the parent event. Backend inserts reminders with `eventId` + `reminderDue` only.
- **Prisma migrations:** no proven baseline or application migration script exists yet. The Prisma migration tree currently contains a reference and contract snapshot. Review a baseline/forward migration plan before generating or applying migrations; never initialize/reset or apply schema changes against a populated database without that plan.
- **CORS + cookies:** frontend requests use `credentials: 'include'`; backend CORS allows configured origins and credentials. Keep origins/env aligned when running locally.
- **Continuous session:** access JWT remains short-lived and is verified for every protected request with `authorizedParties` (`authenticate`). Refresh tokens are opaque, hash-stored, rotated, Origin-gated, and bound to an active Clerk session. `POST /api/auth/refresh` requires a fresh frontend-minted `sessionToken` (with an allowlisted `azp`), which the backend verifies before rotating; backend never mints JWTs (backend-minted tokens lack the browser `Origin`-derived `azp` claim). Refresh routes require the `refresh_sessions` table to exist.
- **Styling:** plain CSS in `src/index.css` and `src/App.css` (no Tailwind/component library). Preserve existing visual language; see `DESIGN.md`.
- **Date utilities:** week starts Monday; calendar views are `Day | Week | Month | Year`.
- **Generated/build artifacts:** `backend/dist` exists. If backend source changes, rebuild so runtime (`server.js` -> `dist/server.js`) matches.

## What not to touch / cautions
- **No commits without explicit consent.** Never commit or stage-and-commit changes unless the user explicitly asks for a commit. Leave edits uncommitted in the working tree and ask first — this applies even during agent/subagent workflows.
- Do not commit or expose secrets (`.env`, Clerk secret key, database credentials, tokens).
- Do not hand-edit `node_modules/` or unrelated generated output.
- Keep `supabase/migrations/` canonical for SQL-only helpers, triggers, grants, and RLS/initplan behavior. Do not apply Prisma schema changes until a reviewed baseline/forward migration plan is established.
- The refresh-session contract and SQL migration artifact are present; `supabase/migrations/20261222170000_refresh_sessions.sql` has been applied to the deployed database (local/dev databases must apply it before using refresh routes). Do not run `migrate`, `db push`, reset, or apply further schema changes to a populated database until the baseline/forward migration plan is reviewed.
- Keep docs aligned with actual code paths/behavior when changing auth, routes, or data flow.
- There are no automated tests configured for backend (`npm test` is a placeholder) and no frontend test script; validate changes carefully. (Do not add broad refactors without need.)
