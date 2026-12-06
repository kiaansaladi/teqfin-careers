-- TEQFIN Careers: step 5 = "helpdesk" role (view-only team member).
-- Helpdesk can see every job (including drafts), every application and CV,
-- but cannot add, change or delete anything.
-- Run this whole file ONCE in Supabase > SQL Editor, after files 02 and 03. It is safe to run again.

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('seeker','helpdesk','staff','admin'));

create or replace function public.set_user_role(target uuid, new_role text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() is distinct from 'admin' then
    raise exception 'Only an admin can change roles';
  end if;
  if target = auth.uid() then
    raise exception 'You cannot change your own role';
  end if;
  if new_role not in ('seeker','helpdesk','staff','admin') then
    raise exception 'Unknown role %', new_role;
  end if;
  update public.profiles set role = new_role where id = target;
end;
$$;

-- Reading: helpdesk can see what staff can see.
drop policy if exists "staff read all jobs" on public.jobs;
create policy "staff read all jobs"
  on public.jobs for select
  using (public.my_role() in ('helpdesk','staff','admin'));

drop policy if exists "read own or staff reads all applications" on public.applications;
create policy "read own or staff reads all applications"
  on public.applications for select
  using (user_id = auth.uid() or public.my_role() in ('helpdesk','staff','admin'));

drop policy if exists "read own cv or staff reads all" on storage.objects;
create policy "read own cv or staff reads all"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'cvs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.my_role() in ('helpdesk','staff','admin'))
  );

-- Changing jobs and applications stays limited to staff and admin (unchanged).
