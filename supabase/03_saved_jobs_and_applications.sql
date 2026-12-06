-- TEQFIN Careers: step 3 = saved jobs, job applications and CV uploads.
-- Run this whole file ONCE in Supabase > SQL Editor, after 02_accounts_and_roles.sql.
-- It is safe to run again.

-- 1. Saved jobs: each person sees and changes only their own list.
create table if not exists public.saved_jobs (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  job_id bigint not null references public.jobs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);
alter table public.saved_jobs enable row level security;

drop policy if exists "own saved jobs" on public.saved_jobs;
create policy "own saved jobs"
  on public.saved_jobs for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on table public.saved_jobs from anon, authenticated;
grant select, insert, delete on table public.saved_jobs to authenticated;

-- 2. Applications.
create table if not exists public.applications (
  id bigint generated always as identity primary key,
  job_id bigint not null references public.jobs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  full_name text not null,
  email text not null,
  phone text,
  cover_letter text,
  cv_path text,
  status text not null default 'submitted'
    check (status in ('submitted','reviewing','shortlisted','rejected','hired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, user_id)
);
alter table public.applications enable row level security;

-- Job seekers see their own applications; staff see all.
drop policy if exists "read own or staff reads all applications" on public.applications;
create policy "read own or staff reads all applications"
  on public.applications for select
  using (user_id = auth.uid() or public.my_role() in ('staff','admin'));

-- Anyone signed in can apply, for themselves, to a published job.
drop policy if exists "apply for yourself" on public.applications;
create policy "apply for yourself"
  on public.applications for insert
  with check (
    user_id = auth.uid()
    and status = 'submitted'
    and exists (select 1 from public.jobs j where j.id = job_id and j.status = 'published')
  );

-- Only staff change an application (its status).
drop policy if exists "staff update applications" on public.applications;
create policy "staff update applications"
  on public.applications for update
  using (public.my_role() in ('staff','admin'))
  with check (public.my_role() in ('staff','admin'));

-- People can withdraw their own application.
drop policy if exists "withdraw own application" on public.applications;
create policy "withdraw own application"
  on public.applications for delete
  using (user_id = auth.uid());

revoke all on table public.applications from anon, authenticated;
grant select, delete on table public.applications to authenticated;
grant insert (job_id, full_name, email, phone, cover_letter, cv_path) on table public.applications to authenticated;
grant update (status, updated_at) on table public.applications to authenticated;

-- 3. Private storage for CVs (PDF or Word, up to 5 MB).
--    Files go in a folder named after the person's account id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cvs', 'cvs', false, 5242880, array[
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "upload own cv" on storage.objects;
create policy "upload own cv"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "read own cv or staff reads all" on storage.objects;
create policy "read own cv or staff reads all"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'cvs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.my_role() in ('staff','admin'))
  );

drop policy if exists "delete own cv" on storage.objects;
create policy "delete own cv"
  on storage.objects for delete to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);
