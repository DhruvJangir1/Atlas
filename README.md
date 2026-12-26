# Atlas

Atlas is a calendar web app for students to track assignments, homework, and tests in a familiar Google Calendar-style interface.

The app includes:
- a landing page with an interactive sample calendar preview,
- Clerk-powered sign in/sign up,
- an authenticated calendar workspace (Day/Week/Month/Year views),
- event creation with multiple reminder rows (reminders are stored/displayed; delivery is not implemented),
- a small Express backend that verifies Clerk sessions, maintains a rotating refresh session, and reads/writes Atlas data through Prisma ORM over PostgreSQL.

## Repo structure

- `src/` — React + TypeScript + Vite frontend
- `backend/` — Express + TypeScript API (compiled to `backend/dist`)
- `backend/src/prisma/` — Prisma ORM runtime, contract, and generated artifacts
- `backend/prisma/migrations/` — Prisma migration workspace (reference and contract snapshot only; no proven baseline/apply workflow)
- `supabase/migrations/` — canonical SQL helpers, triggers, grants, RLS policies, and initplan behavior
- `prisma.config.ts` — root Prisma ORM configuration
- `PRD.md`, `PRODUCT.md`, `DESIGN.md` — product/visual context
- `AGENTS.md` — agent-focused codebase guide

## Tech stack

- Frontend: React 19, TypeScript, Vite, `@clerk/react`, plain CSS
- Backend: Node.js, Express 5, `@clerk/backend`, Prisma ORM 8 RC
- Data/auth: Clerk (auth) + PostgreSQL through Prisma ORM (`DATABASE_URL`)

## Local development

### 1) Frontend

```bash
npm install
npm run dev
```

Frontend runs with Vite (default: `http://localhost:5173`).

### 2) Backend

```bash
cd backend
npm install
npm run build
npm start
```

Backend runs on `http://localhost:3000` by default.

For backend TypeScript watching during development:

```bash
cd backend
npm run watch
```

If you point the frontend at a local backend, set `VITE_RENDER_API_URL=http://localhost:3000` before starting Vite. If you point it at the deployed backend, use the Render web service URL (not a deploy hook).

> Note: `backend/package.json` also has a `dev` script, but it runs build/start before nodemon and can be confusing. Prefer running `watch` and `start` in separate terminals.

## Environment variables (names only)

Do not commit secrets. Create local `.env` files as needed.

### Frontend (`.env` at repo root)
- `VITE_CLERK_PUBLISHABLE_KEY` (required)
- `VITE_RENDER_API_URL` (required; Render **web service** base URL, e.g. `https://<service>.onrender.com`, not a deploy-hook URL). Vite inlines this at build time, so it must be set in the hosting/build environment before `npm run build`; redeploy after changing it. Use `http://localhost:3000` only for a local backend.

### Backend (`backend/.env`)
- `PORT` (required; supplied by Render for the backend web service)
- `NODE_ENV` (required)
- `ALLOWED_ORIGINS` (required comma-separated frontend origins)
- `CLERK_SECRET_KEY` (required)
- `CLERK_AUTHORIZED_PARTIES` (required, comma-separated)
- `DATABASE_URL` (required)
- `ATLAS_SESSION_COOKIE_NAME` (required)
- `ATLAS_SESSION_COOKIE_DOMAIN` (optional; sets a cookie domain when needed)
- `ATLAS_REFRESH_COOKIE_NAME` (required)
- `ATLAS_REFRESH_TTL_DAYS` (optional positive integer; default `7`)

The refresh cookie is capped by the Clerk session expiry. Refresh requests require an `Origin` listed in `ALLOWED_ORIGINS` and a fresh frontend-minted Clerk `sessionToken` in the JSON body (`getToken({ skipCache: true })`). The backend verifies that token with `CLERK_AUTHORIZED_PARTIES` and rotates the refresh cookie; it does not mint JWTs. The browser refreshes before access-token expiry and when a protected request returns a session-related 401. The `refresh_sessions` table (`supabase/migrations/20261222170000_refresh_sessions.sql`) must exist in the database.

## API overview (current)

- `GET /api/health`
- `POST /api/auth/session` — verify the Clerk session, upsert the Atlas user, and set short-lived access plus refresh cookies
- `POST /api/auth/refresh` — require an allowed `Origin`, a fresh `{ sessionToken }`, and the refresh cookie; verify the JWT (`authorizedParties`, `sid` match, live Clerk session), set `atlas_session`, and rotate the refresh cookie
- `GET /api/auth/me` — current authenticated user
- `POST /api/auth/logout` — revoke the presented refresh session and clear both cookies
- `GET /api/events` — list current user's events + reminders
- `POST /api/events` — create event (and optional reminders)
- `GET /api/events/:eventId` — fetch one event

## Current limitations

- Event edit/delete is local-only in the UI right now (backend update/delete endpoints are not implemented).
- Reminder times are stored and shown, but reminder delivery (email/cron) is not implemented.
- No automated backend/frontend test suite is configured yet.

## More details

- `AGENTS.md` — codebase map and implementation notes for coding agents
- `PRODUCT.md` — product behavior/scope
- `DESIGN.md` — UI/design system notes
- `supabase/migrations/` — canonical SQL source for helper functions, triggers, grants, and RLS behavior

Prisma migration generation or apply requires a reviewed baseline/forward migration plan. The current Prisma migration tree contains only a reference and contract snapshot; do not initialize/reset the database or apply schema changes against a populated database.
