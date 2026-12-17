# Atlas Backend System Design (Current)

## 1. Overview

The backend is a small Express + TypeScript REST API that:
- verifies Clerk session tokens,
- creates/reads Atlas users in PostgreSQL through Prisma ORM,
- creates/reads events and reminders for the authenticated user.

Runtime entry is `backend/server.js`, which loads env and starts the compiled server from `backend/dist/server.js`.

## 2. Tech stack

- Node.js + Express 5
- TypeScript (`backend/src` -> compiled to `backend/dist`)
- `@clerk/backend` (token verification + Clerk user lookup)
- Prisma ORM 8 RC (`@prisma/orm-postgres/runtime`)
- `cookie-parser`, `dotenv`

## 3. Project structure

```text
backend/
  server.js                 # runtime entry
  src/
    server.ts               # app setup, CORS, middleware, route mounting
    config/
      env.ts                # env parsing/validation
      clerk.ts              # Clerk client
    prisma/
      db.ts                  # Prisma ORM runtime and contract loading
      contract.prisma        # database contract source
      contract.json          # runtime contract copied into dist at build
    routes/
      auth.ts               # session/me/logout
      eventHandler.ts       # event create/read endpoints
    middleware/
      authenticate.ts       # cookie session auth -> req.auth
    services/
      authService.ts        # upsert/find Atlas user
      eventService.ts       # validate input, create/read events+reminders
    lib/
      verifySession.ts      # Clerk token verification
      sessionCookie.ts      # cookie read/set/clear
      http.ts               # async handler + error handler
      httpError.ts          # HttpError class
      types.ts              # shared backend types
```

## 4. Environment/config

`src/config/env.ts` validates required env vars at startup. Root `prisma.config.ts` configures the ORM contract and migration directory.

Required:
- `CLERK_SECRET_KEY`
- `DATABASE_URL` (direct PostgreSQL connection)

Common/optional:
- `PORT` (default `3000`)
- `NODE_ENV`
- `ALLOWED_ORIGINS` (comma-separated; preferred) or `WEB_ORIGIN` (fallback, default `http://localhost:5173`)
- `CLERK_AUTHORIZED_PARTIES` (comma-separated)
- `ATLAS_SESSION_COOKIE_NAME` (default `atlas_session`)
- `ATLAS_SESSION_COOKIE_DOMAIN`

Cookie behavior:
- `httpOnly: true`
- `sameSite: 'lax'` in dev, `'none'` in production
- `secure: true` in production

## 5. Auth flow (actual)

1. Frontend sends Clerk session token to `POST /api/auth/session`.
2. Backend verifies token with Clerk (`verifyToken` + secret key / authorized parties).
3. Backend fetches Clerk user and upserts a row in PostgreSQL `users` (`clerk_id`, `email`, `last_logged_in`) through `db.orm`.
4. Backend stores the Clerk token in an httpOnly cookie (`atlas_session` by default).
5. Protected endpoints use `authenticate` middleware:
   - read cookie
   - verify token with Clerk
   - load Atlas user by `clerk_id`
   - attach `{ clerkUserId, user }` to `req.auth`

`POST /api/auth/logout` clears the session cookie.

## 6. API routes (current)

Public:
- `GET /api/health` -> `{ status: "ok" }`
- `POST /api/auth/session` -> verifies token, sets cookie, returns `{ user }`
- `POST /api/auth/logout` -> clears cookie

Protected (cookie session required):
- `GET /api/auth/me` -> `{ clerkUserId, user }`
- `GET /api/events` -> `{ user, events, reminders }` (events include nested reminders)
- `POST /api/events` -> creates event and optional reminders, returns `{ event }`
- `GET /api/events/:eventId` -> returns `{ event }` (owned by current user)

No update/delete event endpoints are implemented yet.

## 7. Data access / schema notes

PostgreSQL tables used by backend code (modeled in `backend/src/prisma/contract.prisma`):
- `users` (`id`, `clerk_id`, `email`, `created_at`, `last_logged_in`)
- `events` (`id`, `created_by`, `subject`, `color`, `created_at`, `active_time`, `event_title`)
- `reminders` (`id`, `event_id`, `created_by`, `reminder_due`, `created_at`, `subject`, `event_title`)

Important behavior:
- Backend accesses PostgreSQL through Prisma ORM and explicitly scopes user-owned queries by authenticated Atlas user ID (`createdBy = user.id`).
- `supabase/migrations/` remains the canonical SQL source for helper functions, triggers, grants, and RLS policies/initplan behavior that the Prisma contract cannot represent:
  - reminders inherit event fields via trigger,
  - event updates propagate to reminders,
  - RLS policies encode Clerk JWT / mapped Atlas user rules. Current ORM connection does not configure database roles/claims for these policies, so they are not API ORM query protection.

Prisma migration workspace status: it contains a reference and contract snapshot only; there is no proven baseline or application migration workflow. ORM migration generation/apply requires a reviewed baseline/forward migration plan. Do not initialize/reset or apply schema changes against a populated database before that plan exists.

## 8. Request validation / error handling

- `eventService.parseCreateEventInput()` validates payload shape and timestamps.
- `POST /api/events` accepts `eventTitle`/`event_title` and `activeTime`/`active_time` style inputs, and reminder `reminderDue`/`reminder_due`.
- Errors are normalized via `HttpError` + `errorHandler` (`{ error, details? }`).

## 9. Local dev commands

From `backend/`:
- `npm install`
- `npm run build` (compile TS to `dist/`)
- `npm start` (run `server.js`)
- `npm run watch` (TS watch)

`npm run dev` exists but is awkward (`build && start && nodemon server.js`); prefer explicit build/watch + start processes.

## 10. Current limitations / gaps

- No event update/delete endpoints.
- No reminder delivery system (no Resend integration, no cron job).
- No automated tests (`npm test` is placeholder).
- CORS is implemented manually in `server.ts` (not `cors` package). Keep origin env config correct for frontend credentialed requests.
