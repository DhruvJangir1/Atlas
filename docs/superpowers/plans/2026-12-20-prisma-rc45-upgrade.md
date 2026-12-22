# Prisma 8 rc45 Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the Prisma `8.0.0-rc.45` CLI / `8.0.0-rc.29` ORM upgrade so the backend can save Clerk users and the existing Supabase database has a valid contract signature.

**Architecture:** The root Vite package owns the Prisma CLI and contract source; the `backend/` package owns the runtime ORM and compiled `dist/`. Root config emits the contract, the backend copies it into `dist/`, and the database is signed in place without schema changes.

**Tech Stack:** Prisma 8 RC CLI/ORM, TypeScript, Express 5, PostgreSQL/Supabase, npm on Windows PowerShell.

**Spec:** `docs/superpowers/specs/2026-12-20-prisma-rc45-upgrade-design.md`

## Global Constraints

- Use `npm.cmd` for every npm command and `npx.cmd` for every npx command.
- Root CLI must remain `prisma@8.0.0-rc.45`; every `@prisma/orm-*` package in root and backend must remain `8.0.0-rc.29`.
- Do not read, print, or commit `.env` files, secrets, tokens, or database URLs.
- Do not run schema reset, drop, push, or new migrations against the database.
- Do not push to GitHub or redeploy Render; those are user actions after verification.
- Work only on the existing `fix/render-api-base-url` branch.
- Keep changes minimal; no broad refactors.

## Review Focus

- Unsupported `skills.agents` entry `"opencode"` makes rc45 config invalid → `npx.cmd prisma skills sync` must exit 0.
- rc29 renamed ORM `.update()` to `.updateFirst()` → backend type-check must pass after the rename.
- Contract artifacts must match the rc29 runtime → `contract.json` in source and `dist` must be byte-identical after emit/build.
- Missing DB contract signature causes `CONTRACT.SIGNATURE_READ_FAILED` → `db sign --no-advance-ref` must sign without changing refs.
- Stale `node_modules` can leave old rc28 packages installed → `npm.cmd ls` must show exact target versions.

---

### Task 1: Make Prisma config valid under rc45

**Files:**
- Modify: `prisma.config.ts`

**Interfaces:**
- Consumes: Prisma CLI `8.0.0-rc.45` config schema.
- Produces: A config where `skills.agents` contains only agent names known to rc45.

- [ ] **Step 1: Remove the unsupported agent name**

Edit `prisma.config.ts` so `skills` becomes exactly:

```ts
  skills: {
    agents: ["claude", "cursor", "agents", "devin"],
  },
```

- [ ] **Step 2: Verify config validation**

Run from repo root:

```powershell
npx.cmd prisma skills sync
```

Expected: exit code 0; no `CLI.CONFIG_SECTION_INVALID` or `SKILLS.CONFIG_INVALID`.

- [ ] **Step 3: Commit**

```bash
git add prisma.config.ts
git commit -m "fix prisma skills config for rc45"
```

---

### Task 2: Rename the rc29 ORM write call

**Files:**
- Modify: `backend/src/services/authService.ts`

**Interfaces:**
- Consumes: `@prisma/orm-postgres@8.0.0-rc.29` collection method `updateFirst`.
- Produces: Backend source that type-checks under rc29.

- [ ] **Step 1: Apply the exact rename**

Change only this line in `backend/src/services/authService.ts`:

```ts
          .update({ email, lastLoggedIn });
```

to:

```ts
          .updateFirst({ email, lastLoggedIn });
```

- [ ] **Step 2: Verify TypeScript**

Run:

```powershell
cd backend
npx.cmd tsc -p tsconfig.json --noEmit
cd ..
```

Expected: exit code 0; no `TS2339` on `update`.

- [ ] **Step 3: Commit**

```bash
git add backend/src/services/authService.ts
git commit -m "rename ORM update to updateFirst for prisma rc29"
```

---

### Task 3: Regenerate the contract with rc45

**Files:**
- Modify: `backend/src/prisma/contract.json`
- Modify: `backend/src/prisma/contract.d.ts`

**Interfaces:**
- Consumes: `prisma.config.ts` from Task 1 and root CLI `prisma@8.0.0-rc.45`.
- Produces: Contract artifacts consumed by the backend build in Task 4.

- [ ] **Step 1: Emit the contract**

Run from repo root:

```powershell
npx.cmd prisma contract emit
```

Expected: exit code 0 and no structured error envelope.

- [ ] **Step 2: Verify artifacts parse**

Run:

```powershell
node -e "const fs=require('fs'); JSON.parse(fs.readFileSync('backend/src/prisma/contract.json','utf8')); console.log('contract.json valid')"
```

Expected output: `contract.json valid`.

- [ ] **Step 3: Commit**

```bash
git add backend/src/prisma/contract.json backend/src/prisma/contract.d.ts
git commit -m "regenerate prisma contract with rc45"
```

If git reports no changes to those files, commit with `--allow-empty` using the same message and note it in the report.

---

### Task 4: Rebuild the backend and verify the copied contract

**Files:**
- Modify: `backend/dist/**` (generated build output)

**Interfaces:**
- Consumes: Source fix from Task 2 and contract from Task 3.
- Produces: Runtime `backend/dist/` matching source and contract.

- [ ] **Step 1: Build the backend**

Run:

```powershell
cd backend
npm.cmd run build
cd ..
```

Expected: exit code 0.

- [ ] **Step 2: Verify source and dist contracts match**

Run:

```powershell
node -e "const fs=require('fs'); const a=fs.readFileSync('backend/src/prisma/contract.json','utf8'); const b=fs.readFileSync('backend/dist/prisma/contract.json','utf8'); if(a!==b) process.exit(1); console.log('contracts match')"
```

Expected output: `contracts match`.

- [ ] **Step 3: Commit generated output**

```bash
git add backend/dist
git commit -m "rebuild backend with prisma rc29 contract"
```

---

### Task 5: Sign the existing database

**Files:** None (database-side signature only).

**Interfaces:**
- Consumes: Emitted contract from Task 3 and `DATABASE_URL` from the execution environment.
- Produces: A signed database; no repo file changes.

- [ ] **Step 1: Check the database URL is available without printing it**

Run:

```powershell
node -e "console.log(Boolean(process.env.DATABASE_URL))"
```

Expected output: `true`.

If it prints `false`, stop this task and report `DONE_WITH_CONCERNS`: the user must run the next two commands locally with their real `DATABASE_URL`.

- [ ] **Step 2: Sign without advancing a ref**

Run:

```powershell
npx.cmd prisma db sign --no-advance-ref
```

Expected: exit code 0 and a successful sign result for every space.

- [ ] **Step 3: Verify the signature**

Run:

```powershell
npx.cmd prisma db verify --signature-only
```

Expected: exit code 0.

- [ ] **Step 4: Commit nothing**

No commit for this task; it changes the database, not the repository.

---

### Task 6: Final verification and handoff

**Files:** None.

**Interfaces:**
- Consumes: All prior tasks.
- Produces: A clean report for the user; no push or redeploy.

- [ ] **Step 1: Verify installed versions**

Run:

```powershell
npm.cmd ls prisma @prisma/orm-postgres @prisma/orm-framework @prisma/orm-toolchain @prisma/orm-family-sql @prisma/orm-target-postgres --depth=0
```

Expected: `prisma@8.0.0-rc.45` and all `@prisma/orm-*@8.0.0-rc.29`.

- [ ] **Step 2: Verify remaining changes are intentional**

Run:

```powershell
git status --short
```

Expected: only intended committed/uncommitted work; no `.env` files.

- [ ] **Step 3: Stop before external actions**

Do not push or redeploy. Report status and tell the user to commit any remaining intended files, push, redeploy Render, then retry sign-in.
