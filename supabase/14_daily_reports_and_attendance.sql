-- TEQFIN Careers: step 14 = daily work reports and check-in / check-out.
-- Run this whole file ONCE in Supabase > SQL Editor. It is safe to run again.
--
-- Who can see what:
--   * Each team member (staff or admin) sees only their own reports and check-in times.
--   * Admins see everyone's.
--   * Check-in and check-out times are set by the database clock, so nobody can type a different time.
--   * Job seekers and visitors cannot see or add anything here.

-- 1. Check-in / check-out ---------------------------------------------------------------
create table if not exists public.attendance (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  work_date date not null,                 -- the person's local date
  tz text not null default 'Asia/Kolkata', -- where they checked in from, e.g. Asia/Kolkata or Asia/Dubai
  check_in_at timestamptz not null default now(),
  check_out_at timestamptz,
  unique (user_id, work_date)
);
alter table public.attendance enable row level security;

drop policy if exists "own or admin reads attendance" on public.attendance;
create policy "own or admin reads attendance"
  on public.attendance for select
  using (
    (user_id = auth.uid() and public.my_role() in ('staff','admin'))
    or public.my_role() = 'admin'
  );

-- No direct writes: only the two functions below can add or change times.
revoke all on table public.attendance from anon, authenticated;
grant select on table public.attendance to authenticated;

-- A valid time zone name, or India time if the browser sent something unexpected.
create or replace function public.safe_tz(tz text)
returns text language sql stable set search_path = '' as $$
  select coalesce((select name from pg_catalog.pg_timezone_names where name = tz limit 1), 'Asia/Kolkata')
$$;

create or replace function public.check_in(tz text)
returns public.attendance language plpgsql security definer set search_path = '' as $$
declare
  z text := public.safe_tz(tz);
  rec public.attendance;
begin
  if public.my_role() is distinct from 'staff' and public.my_role() is distinct from 'admin' then
    raise exception 'Only the TEQFIN team can check in';
  end if;
  insert into public.attendance (user_id, work_date, tz, check_in_at)
  values (auth.uid(), (now() at time zone z)::date, z, now())
  on conflict (user_id, work_date) do nothing;
  select * into rec from public.attendance
  where user_id = auth.uid() and work_date = (now() at time zone z)::date;
  return rec;
end;
$$;

create or replace function public.check_out(tz text)
returns public.attendance language plpgsql security definer set search_path = '' as $$
declare
  z text := public.safe_tz(tz);
  rec public.attendance;
begin
  if public.my_role() is distinct from 'staff' and public.my_role() is distinct from 'admin' then
    raise exception 'Only the TEQFIN team can check out';
  end if;
  update public.attendance set check_out_at = now()
  where user_id = auth.uid() and work_date = (now() at time zone z)::date
  returning * into rec;
  if rec.id is null then
    -- Working past midnight: close the still-open check-in from the last 18 hours.
    update public.attendance set check_out_at = now()
    where id = (select a.id from public.attendance a
                where a.user_id = auth.uid() and a.check_out_at is null and a.check_in_at > now() - interval '18 hours'
                order by a.check_in_at desc limit 1)
    returning * into rec;
  end if;
  if rec.id is null then
    raise exception 'Please check in first.';
  end if;
  return rec;
end;
$$;

revoke all on function public.safe_tz(text) from public, anon;
revoke all on function public.check_in(text) from public, anon;
revoke all on function public.check_out(text) from public, anon;
grant execute on function public.safe_tz(text) to authenticated;
grant execute on function public.check_in(text) to authenticated;
grant execute on function public.check_out(text) to authenticated;

-- 2. Daily work reports -----------------------------------------------------------------
create table if not exists public.daily_reports (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  report_date date not null,
  done text not null check (length(trim(done)) between 1 and 4000),
  hours numeric(4,1) check (hours is null or (hours >= 0 and hours <= 24)),
  blockers text check (length(blockers) <= 2000),
  tomorrow text check (length(tomorrow) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, report_date)
);
create index if not exists daily_reports_date_idx on public.daily_reports (report_date);
alter table public.daily_reports enable row level security;

drop policy if exists "own or admin reads reports" on public.daily_reports;
create policy "own or admin reads reports"
  on public.daily_reports for select
  using (
    (user_id = auth.uid() and public.my_role() in ('staff','admin'))
    or public.my_role() = 'admin'
  );

drop policy if exists "team writes own report" on public.daily_reports;
create policy "team writes own report"
  on public.daily_reports for insert
  with check (user_id = auth.uid() and public.my_role() in ('staff','admin'));

drop policy if exists "team edits own report" on public.daily_reports;
create policy "team edits own report"
  on public.daily_reports for update
  using (user_id = auth.uid() and public.my_role() in ('staff','admin'))
  with check (user_id = auth.uid());

revoke all on table public.daily_reports from anon, authenticated;
grant select, insert on table public.daily_reports to authenticated;
grant update (done, hours, blockers, tomorrow) on table public.daily_reports to authenticated;

-- Reports are for today (allowing for time zones): no back-dating or future dates.
-- Edits keep the original date and creation time.
create or replace function public.daily_reports_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.report_date not between (now() at time zone 'UTC')::date - 1 and (now() at time zone 'UTC')::date + 1 then
      raise exception 'A daily report can only be written for today.';
    end if;
  else
    new.user_id := old.user_id;
    new.report_date := old.report_date;
    new.created_at := old.created_at;
    new.updated_at := now();
  end if;
  return new;
end;
$$;
revoke all on function public.daily_reports_guard() from public, anon, authenticated;
drop trigger if exists daily_reports_guard on public.daily_reports;
create trigger daily_reports_guard
  before insert or update on public.daily_reports
  for each row execute function public.daily_reports_guard();
