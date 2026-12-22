# Prisma 8 rc45 Upgrade — Design

**Date:** 2026-12-20
**Status:** Approved by user ("go. don't make mistakes")

## Intent

Fix the deployed Atlas `CONTRACT.SIGNATURE_READ_FAILED` error by aligning the Prisma CLI and ORM packages on the matched `8.0.0-rc.45` CLI / `8.0.0-rc.29` runtime set, regenerating the contract, making the one rc29 API rename, rebuilding the backend, and signing the existing Supabase database. The existing `users`, `events`, and `reminders` schema and data must not be reset or migrated.

## Goals

- Root CLI: `prisma@8.0.0-rc.45`.
- Root and backend ORM packages: all `@prisma/orm-*@8.0.0-rc.29`.
- Prisma config validates under rc45 and `prisma skills sync` succeeds.
- Contract artifacts regenerated with rc45 and copied into `backend/dist`.
- Backend compiles under rc29 (`updateFirst` rename).
- Existing database signed without advancing a migration ref.

## Non-goals

- No schema reset, drop, push, or new migration.
- No change to Clerk auth flow or user model.
- No push to GitHub or redeploy from this session; those remain user actions after verification.
- No reminder delivery/email/cron work.

## Constraints

- Use `npm.cmd` for every npm invocation and `npx.cmd` for every npx invocation (Windows PowerShell requirement).
- Do not read, print, or commit `.env` files or secrets.
- `DATABASE_URL` must be supplied by the user for the DB-sign step if it is not already in the execution shell.
- Keep changes minimal; no broad refactors.
- Work on the existing `fix/render-api-base-url` branch; do not switch to main/master.

## Approaches

1. **Upgrade in place (chosen).** Root and backend already have the target package versions installed after the forced install. Finish the four remaining edits/generations, then sign the DB. Least churn and directly addresses the version mismatch.
2. **Roll back to rc43/rc28.** Would discard already-completed package work and still require signing the DB; rejected.
3. **Change auth/user storage to Supabase-only.** Does not address the Prisma contract-signature error; rejected.

## How it will be done

1. Remove the unsupported `"opencode"` entry from `skills.agents` in `prisma.config.ts`.
2. Rename the single ORM write call in `backend/src/services/authService.ts` from `.update(...)` to `.updateFirst(...)`.
3. Run `npx.cmd prisma skills sync` and `npx.cmd prisma contract emit`.
4. Rebuild `backend/` so `dist/` matches source and regenerated contract.
5. Run `npx.cmd prisma db sign --no-advance-ref` against the existing database.
6. Verify with `npm.cmd ls`, backend build, and `npx.cmd prisma db verify --signature-only` where possible; then hand back for commit/push/redeploy.

## Decisions left to the implementer

None that change the design. Any surprise (e.g., `db sign` schema verification failure) is reported rather than worked around with reset/migration/force flags.
