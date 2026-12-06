-- TEQFIN Careers: step 2 = accounts, roles and team job management.
-- Run this whole file ONCE in Supabase > SQL Editor, after schema.sql.
-- It is safe to run again.

-- 1. A profile for every account. role decides what the person can do:
--    seeker = job seeker (default), staff = can manage jobs, admin = staff + can manage the team.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'seeker' check (role in ('seeker','staff','admin')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- Create the profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts that existed before this file was run also get a profile.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- The signed-in person's role (null when signed out).
create or replace function public.my_role()
returns text language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;

-- People can see their own profile; admins can see everyone's.
drop policy if exists "read own profile or admin reads all" on public.profiles;
create policy "read own profile or admin reads all"
  on public.profiles for select
  using (id = auth.uid() or public.my_role() = 'admin');

-- People can change their own name, but never their own role.
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile"
  on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name) on table public.profiles to authenticated;

-- Only an admin can change someone's role, and not their own
-- (so the site can never be left without an admin by accident).
create or replace function public.set_user_role(target uuid, new_role text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() is distinct from 'admin' then
    raise exception 'Only an admin can change roles';
  end if;
  if target = auth.uid() then
    raise exception 'You cannot change your own role';
  end if;
  if new_role not in ('seeker','staff','admin') then
    raise exception 'Unknown role %', new_role;
  end if;
  update public.profiles set role = new_role where id = target;
end;
$$;
revoke all on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;

-- 2. Extra job fields.
alter table public.jobs add column if not exists description text;
alter table public.jobs add column if not exists created_by uuid references auth.users(id) on delete set null default auth.uid();
alter table public.jobs add column if not exists updated_at timestamptz not null default now();

-- 3. Staff and admins can see every job (including drafts) and add, edit and delete jobs.
drop policy if exists "staff read all jobs" on public.jobs;
create policy "staff read all jobs"
  on public.jobs for select
  using (public.my_role() in ('staff','admin'));

drop policy if exists "staff add jobs" on public.jobs;
create policy "staff add jobs"
  on public.jobs for insert
  with check (public.my_role() in ('staff','admin'));

drop policy if exists "staff edit jobs" on public.jobs;
create policy "staff edit jobs"
  on public.jobs for update
  using (public.my_role() in ('staff','admin'))
  with check (public.my_role() in ('staff','admin'));

drop policy if exists "staff delete jobs" on public.jobs;
create policy "staff delete jobs"
  on public.jobs for delete
  using (public.my_role() in ('staff','admin'));

grant insert, update, delete on table public.jobs to authenticated;

-- 4. Make yourself the first admin.
--    First create your account on the website, then replace the email below
--    with yours and run ONLY this line (select it, then click Run):
-- update public.profiles set role = 'admin' where email = 'you@example.com';
