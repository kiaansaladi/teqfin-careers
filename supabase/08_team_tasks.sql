-- TEQFIN Careers: step 8 = team task board (weekly duties).
-- Run this whole file ONCE in Supabase > SQL Editor, after 02_accounts_and_roles.sql.
-- It is safe to run again.
--
-- Who can do what:
--   * Staff and admins can see every task, so the whole team knows who is doing what.
--   * Staff and admins can add tasks (for themselves or a colleague).
--   * The person who created a task, or any admin, can edit or delete it.
--   * The person a task is assigned to can move it between To do / In progress / Done
--     and add an update note, but cannot change anything else.
--   * Job seekers and signed-out visitors cannot see tasks at all.

-- 1. The list of team members (staff + admins), so staff can pick a colleague
--    without being able to read job seekers' profiles.
create or replace function public.team_members()
returns table (id uuid, full_name text, email text, role text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.my_role() is distinct from 'staff' and public.my_role() is distinct from 'admin' then
    raise exception 'Only the TEQFIN team can see the team list';
  end if;
  return query
    select p.id, p.full_name, p.email, p.role
    from public.profiles p
    where p.role in ('staff','admin')
    order by coalesce(nullif(p.full_name, ''), p.email);
end;
$$;
revoke all on function public.team_members() from public, anon;
grant execute on function public.team_members() to authenticated;

-- 2. Tasks.
create table if not exists public.team_tasks (
  id bigint generated always as identity primary key,
  title text not null check (length(trim(title)) between 1 and 200),
  details text check (length(details) <= 4000),
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  due_date date,
  priority text not null default 'normal' check (priority in ('low','normal','high')),
  status text not null default 'todo' check (status in ('todo','in_progress','done')),
  update_note text check (length(update_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists team_tasks_assigned_idx on public.team_tasks (assigned_to, status);
alter table public.team_tasks enable row level security;

drop policy if exists "team reads tasks" on public.team_tasks;
create policy "team reads tasks"
  on public.team_tasks for select
  using (public.my_role() in ('staff','admin'));

drop policy if exists "team adds tasks" on public.team_tasks;
create policy "team adds tasks"
  on public.team_tasks for insert
  with check (public.my_role() in ('staff','admin') and created_by = auth.uid());

drop policy if exists "creator, assignee or admin updates tasks" on public.team_tasks;
create policy "creator, assignee or admin updates tasks"
  on public.team_tasks for update
  using (
    public.my_role() = 'admin'
    or (public.my_role() = 'staff' and (created_by = auth.uid() or assigned_to = auth.uid()))
  )
  with check (public.my_role() in ('staff','admin'));

drop policy if exists "creator or admin deletes tasks" on public.team_tasks;
create policy "creator or admin deletes tasks"
  on public.team_tasks for delete
  using (public.my_role() = 'admin' or (public.my_role() = 'staff' and created_by = auth.uid()));

revoke all on table public.team_tasks from anon, authenticated;
grant select, insert, delete on table public.team_tasks to authenticated;
grant update (title, details, assigned_to, due_date, priority, status, update_note) on table public.team_tasks to authenticated;

-- 3. Keep timestamps right, and stop an assignee from changing more than the status/update note.
create or replace function public.team_tasks_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.assigned_to is not null
     and (tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to)
     and not exists (select 1 from public.profiles p where p.id = new.assigned_to and p.role in ('staff','admin')) then
    raise exception 'Tasks can only be given to TEQFIN team members.';
  end if;
  if tg_op = 'UPDATE' then
    if public.my_role() is distinct from 'admin'
       and old.created_by is distinct from auth.uid()
       and (new.title, new.details, new.assigned_to, new.due_date, new.priority)
           is distinct from (old.title, old.details, old.assigned_to, old.due_date, old.priority) then
      raise exception 'Only the person who created this task (or an admin) can change it. You can update its status and note.';
    end if;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.updated_at := now();
  end if;
  if new.status = 'done' and (tg_op = 'INSERT' or old.status is distinct from 'done') then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;
revoke all on function public.team_tasks_guard() from public, anon, authenticated;
drop trigger if exists team_tasks_guard on public.team_tasks;
create trigger team_tasks_guard
  before insert or update on public.team_tasks
  for each row execute function public.team_tasks_guard();
