-- TEQFIN Careers: step 16 = only admins give tasks to other people.
-- Run this whole file ONCE in Supabase > SQL Editor. It is safe to run again.
--
-- After this:
--   * Admins can create tasks for anyone and reassign any task.
--   * Staff can add tasks only for themselves, and cannot change who a task is assigned to.
--   * Staff can still update the status and update note of tasks assigned to them.
-- Tasks that already exist are not changed.

create or replace function public.team_tasks_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  is_admin boolean := public.my_role() = 'admin';
begin
  if not is_admin then
    if tg_op = 'INSERT' then
      if new.assigned_to is null then
        new.assigned_to := auth.uid();
      elsif new.assigned_to is distinct from auth.uid() then
        raise exception 'Only admins can give tasks to other people. You can add tasks for yourself.';
      end if;
    elsif new.assigned_to is distinct from old.assigned_to then
      raise exception 'Only admins can change who a task is assigned to.';
    end if;
  end if;
  if new.assigned_to is not null
     and (tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to)
     and not exists (select 1 from public.profiles p where p.id = new.assigned_to and p.role in ('staff','admin')) then
    raise exception 'Tasks can only be given to TEQFIN team members.';
  end if;
  if tg_op = 'UPDATE' then
    if not is_admin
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
