-- Refresh session design artifact (not applied). Backend stores only SHA-256 hashes
-- of opaque refresh tokens; plaintext refresh tokens live exclusively in httpOnly cookies.

create table if not exists public.refresh_sessions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.users (id) on delete cascade,
  clerk_session_id text not null,
  token_hash      text not null constraint refresh_sessions_token_hash_key unique,
  family_id       uuid not null,
  expires_at      timestamptz(6) not null,
  created_at      timestamptz(6) not null default now(),
  last_used_at    timestamptz(6),
  revoked_at      timestamptz(6),
  replaced_by_id  uuid
);

create index if not exists refresh_sessions_user_id_idx
  on public.refresh_sessions (user_id);

create index if not exists refresh_sessions_clerk_session_id_idx
  on public.refresh_sessions (clerk_session_id);

create index if not exists refresh_sessions_family_id_idx
  on public.refresh_sessions (family_id);

-- RLS enabled with no policies for anon/authenticated: refresh session state is
-- backend-only and must not be readable or writable through the Data API.
alter table public.refresh_sessions enable row level security;

revoke all on public.refresh_sessions from public, anon, authenticated;
grant select, insert, update, delete on public.refresh_sessions to service_role;

notify pgrst, 'reload config';
