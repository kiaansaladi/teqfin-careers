-- TEQFIN Careers: step 17 = safer role changes on the Team page.
-- Run this whole file ONCE in Supabase > SQL Editor. It is safe to run again.
--
-- After this:
--   * Only admins can change roles, and never their own (as before), so there is always an admin.
--   * A job seeker can NOT be made Admin in one step. Make them Staff first, then Admin.
--     So one wrong click can never hand full control to a random job seeker.
--   * Every role change is written to a log (who changed whom, from what, to what, and when).
--     Only admins can read the log. Nobody can edit or delete it from the website.
-- Nobody's current role is changed by this file.

create table if not exists public.role_changes (
  id bigint generated always as identity primary key,
  target uuid references auth.users(id) on delete set null,
  target_email text,
  old_role text,
  new_role text not null,
  changed_by uuid references auth.users(id) on delete set null,
  changed_by_email text,
  created_at timestamptz not null default now()
);
alter table public.role_changes enable row level security;

drop policy if exists "admins read role changes" on public.role_changes;
create policy "admins read role changes"
  on public.role_changes for select
  using (public.my_role() = 'admin');

revoke all on table public.role_changes from anon, authenticated;
grant select on table public.role_changes to authenticated;

create or replace function public.set_user_role(target uuid, new_role text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old text;
  t_email text;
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

  select role, email into old, t_email from public.profiles where id = target for update;
  if not found then
    raise exception 'That account was not found';
  end if;
  if old = new_role then
    return;
  end if;
  if old = 'seeker' and new_role = 'admin' then
    raise exception 'A job seeker cannot be made Admin directly. Make them Staff first, then Admin.';
  end if;

  update public.profiles set role = new_role where id = target;

  insert into public.role_changes (target, target_email, old_role, new_role, changed_by, changed_by_email)
  values (target, t_email, old, new_role, auth.uid(),
          (select email from public.profiles where id = auth.uid()));
end;
$$;
revoke all on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;
