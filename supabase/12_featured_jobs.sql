-- TEQFIN Careers: step 12 = "Featured jobs" row at the top of the job list.
--
-- RUN ON THE TEST DATABASE (teqfin-careers-test) FIRST. Only run on the live database (teqfinv22)
-- after the preview has been checked, and BEFORE merging the pull request.
-- Run the whole file once in Supabase > SQL Editor. It only adds one column; nothing is deleted.
-- It is safe to run again.

-- 1. A yes/no "featured" switch on every job (all jobs start as not featured).
alter table public.jobs add column if not exists featured boolean not null default false;

-- 2. Makes "featured jobs first, newest first" quick to look up.
create index if not exists jobs_featured_idx on public.jobs (featured, created_at desc) where status = 'published';

-- 3. Test database only: feature three of the made-up demo jobs so the row has something to show.
--    (These company names only exist in the test database, so on the live database this changes nothing.)
update public.jobs set featured = true
where featured = false
  and company in ('Example Cyber Labs', 'Sample Cloud Services', 'Example Risk Analytics')
  and not exists (select 1 from public.jobs where featured);

-- No new security rules are needed: staff can already edit jobs, and the public can already read
-- published jobs (including this new column).
