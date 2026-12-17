-- Wrap auth.jwt() so the linter and planner cache the JWT per statement.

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

notify pgrst, 'reload config';
