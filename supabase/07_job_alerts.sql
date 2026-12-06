-- TEQFIN Careers: step 7 = email job alerts.
--
-- Needs 06_job_filters.sql first.
-- RUN ON THE TEST DATABASE (teqfin-careers-test) FIRST. Only run on the live database (teqfinv22)
-- after the team has tested the preview and approved it, and BEFORE merging the pull request.
-- Run the whole file once in Supabase > SQL Editor. It only adds a new table. It is safe to run again.

-- One row per alert. A signed-in job seeker saves the filters they used ("Email me new jobs like these").
-- The daily email job (app/api/alerts/send) reads this table with the server-only secret key.
create table if not exists public.job_alerts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  -- The filters, e.g. {"category":"cybersecurity","cert":"OSCP","mode":"remote","smin":20000}
  filters jsonb not null default '{}'::jsonb,
  frequency text not null default 'daily' check (frequency in ('daily','weekly')),
  -- Secret code in every email's "Unsubscribe" link, so people can stop alerts without signing in.
  unsubscribe_token uuid not null default gen_random_uuid() unique,
  last_sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists job_alerts_user_id_idx on public.job_alerts (user_id);
alter table public.job_alerts enable row level security;

-- Each person sees, adds, changes and removes only their own alerts.
drop policy if exists "own job alerts" on public.job_alerts;
create policy "own job alerts"
  on public.job_alerts for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on table public.job_alerts from anon, authenticated;
grant select, insert, delete on table public.job_alerts to authenticated;
grant update (frequency) on table public.job_alerts to authenticated;

-- At most 10 alerts per person, so nobody can flood the email quota.
create or replace function public.limit_job_alerts()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.job_alerts where user_id = new.user_id) >= 10 then
    raise exception 'You can have up to 10 job alerts. Please delete one first.';
  end if;
  return new;
end;
$$;
drop trigger if exists job_alerts_limit on public.job_alerts;
create trigger job_alerts_limit
  before insert on public.job_alerts
  for each row execute function public.limit_job_alerts();
