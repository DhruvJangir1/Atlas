-- Complete Atlas database schema, security, and indexes.

alter table public.users enable row level security;
alter table public.events enable row level security;
alter table public.reminders enable row level security;

-- PRD: reminders carry the event's subject and title.
alter table public.reminders
  add column if not exists subject text not null,
  add column if not exists event_title text not null;

-- Private helper schema. It is not exposed through the Supabase Data API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated, service_role;
grant usage on schema private to authenticated;

-- Clerk user IDs are text (for example, "user_..."), so auth.uid() cannot be used.
-- Map the Clerk JWT sub claim to the internal users.id UUID.
create or replace function private.atlas_current_user_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
  from public.users as u
  where u.clerk_id = ((select auth.jwt()) ->> 'sub')
$$;

comment on function private.atlas_current_user_id() is
  'Returns the internal Atlas user id for the Clerk sub claim in the current JWT.';

revoke all on function private.atlas_current_user_id() from public, anon, service_role;
grant execute on function private.atlas_current_user_id() to authenticated;

-- Reminder fields inherited from events cannot be forged by the client.
create or replace function private.atlas_sync_reminder_from_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select
    e.created_by,
    e.subject,
    e.created_at,
    e.event_title
  into
    new.created_by,
    new.subject,
    new.created_at,
    new.event_title
  from public.events as e
  where e.id = new.event_id;

  if not found then
    raise exception 'Cannot create reminder: event % does not exist', new.event_id;
  end if;

  return new;
end;
$$;

drop trigger if exists reminders_inherit_event_fields on public.reminders;
create trigger reminders_inherit_event_fields
before insert or update of event_id, created_by, subject, created_at, event_title
on public.reminders
for each row
execute function private.atlas_sync_reminder_from_event();

-- Keep inherited reminder fields in sync when the source event changes.
create or replace function private.atlas_sync_events_to_reminders()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.reminders
  set
    created_by = new.created_by,
    subject = new.subject,
    created_at = new.created_at,
    event_title = new.event_title
  where event_id = new.id;

  return new;
end;
$$;

drop trigger if exists events_sync_reminder_fields on public.events;
create trigger events_sync_reminder_fields
after update of created_by, subject, created_at, event_title
on public.events
for each row
execute function private.atlas_sync_events_to_reminders();

-- Query and foreign-key indexes.
create index if not exists events_created_by_active_time_idx
  on public.events (created_by, active_time);

create index if not exists reminders_event_id_idx
  on public.reminders (event_id);

create index if not exists reminders_created_by_reminder_due_idx
  on public.reminders (created_by, reminder_due);

-- Data API grants. RLS determines which rows each authenticated user can access.
revoke truncate on public.users, public.events, public.reminders from anon, authenticated;

grant select, insert, update, delete on public.users to authenticated, service_role;
grant select, insert, update, delete on public.events to authenticated, service_role;
grant select, insert, update, delete on public.reminders to authenticated, service_role;

-- Users: own profile only.
drop policy if exists "Users can view their own profile" on public.users;
create policy "Users can view their own profile"
on public.users
for select
to authenticated
using (clerk_id = ((select auth.jwt()) ->> 'sub'));

drop policy if exists "Users can insert their own profile" on public.users;
create policy "Users can insert their own profile"
on public.users
for insert
to authenticated
with check (clerk_id = ((select auth.jwt()) ->> 'sub'));

drop policy if exists "Users can update their own profile" on public.users;
create policy "Users can update their own profile"
on public.users
for update
to authenticated
using (clerk_id = ((select auth.jwt()) ->> 'sub'))
with check (clerk_id = ((select auth.jwt()) ->> 'sub'));

-- Events: own events only.
drop policy if exists "Users can view their own events" on public.events;
create policy "Users can view their own events"
on public.events
for select
to authenticated
using (created_by = (select private.atlas_current_user_id()));

drop policy if exists "Users can insert their own events" on public.events;
create policy "Users can insert their own events"
on public.events
for insert
to authenticated
with check (created_by = (select private.atlas_current_user_id()));

drop policy if exists "Users can update their own events" on public.events;
create policy "Users can update their own events"
on public.events
for update
to authenticated
using (created_by = (select private.atlas_current_user_id()))
with check (created_by = (select private.atlas_current_user_id()));

drop policy if exists "Users can delete their own events" on public.events;
create policy "Users can delete their own events"
on public.events
for delete
to authenticated
using (created_by = (select private.atlas_current_user_id()));

-- Reminders: own reminders, and only for an event owned by the same user.
drop policy if exists "Users can view their own reminders" on public.reminders;
create policy "Users can view their own reminders"
on public.reminders
for select
to authenticated
using (created_by = (select private.atlas_current_user_id()));

drop policy if exists "Users can insert reminders for their own events" on public.reminders;
create policy "Users can insert reminders for their own events"
on public.reminders
for insert
to authenticated
with check (
  created_by = (select private.atlas_current_user_id())
  and exists (
    select 1
    from public.events as e
    where e.id = event_id
      and e.created_by = (select private.atlas_current_user_id())
  )
);

drop policy if exists "Users can update their own reminders" on public.reminders;
create policy "Users can update their own reminders"
on public.reminders
for update
to authenticated
using (created_by = (select private.atlas_current_user_id()))
with check (
  created_by = (select private.atlas_current_user_id())
  and exists (
    select 1
    from public.events as e
    where e.id = event_id
      and e.created_by = (select private.atlas_current_user_id())
  )
);

drop policy if exists "Users can delete their own reminders" on public.reminders;
create policy "Users can delete their own reminders"
on public.reminders
for delete
to authenticated
using (created_by = (select private.atlas_current_user_id()));

notify pgrst, 'reload config';
