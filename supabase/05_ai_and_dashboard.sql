-- TEQFIN Careers: step 5 = AI tools usage limit and team dashboard numbers.
-- Run this whole file ONCE in Supabase > SQL Editor. It is safe to run again.

-- 1. Each AI tool use is logged, so the site can limit how many a person can run per day
--    (this keeps the AI bill small).
create table if not exists public.ai_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  tool text not null,
  created_at timestamptz not null default now()
);
alter table public.ai_requests enable row level security;

drop policy if exists "own ai requests" on public.ai_requests;
create policy "own ai requests"
  on public.ai_requests for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on table public.ai_requests from anon, authenticated;
grant select, insert on table public.ai_requests to authenticated;

-- 2. Numbers for the team dashboard. Only staff and admins can call this.
create or replace function public.team_dashboard_stats()
returns json language plpgsql stable security definer set search_path = '' as $$
declare
  result json;
begin
  if public.my_role() is distinct from 'staff' and public.my_role() is distinct from 'admin' then
    raise exception 'Only the TEQFIN team can see the dashboard';
  end if;

  select json_build_object(
    'published_jobs', (select count(*) from public.jobs where status = 'published'),
    'applications_total', (select count(*) from public.applications),
    'applications_week', (select count(*) from public.applications where created_at > now() - interval '7 days'),
    'signups_total', (select count(*) from public.profiles where role = 'seeker'),
    'signups_week', (select count(*) from public.profiles where role = 'seeker' and created_at > now() - interval '7 days'),
    'ai_uses_week', (select count(*) from public.ai_requests where created_at > now() - interval '7 days'),
    'jobs_by_category', (
      select coalesce(json_agg(r order by r.n desc), '[]') from (
        select category as label, count(*) as n from public.jobs where status = 'published' group by category
      ) r),
    'top_jobs', (
      select coalesce(json_agg(r order by r.n desc, r.label), '[]') from (
        select j.title || ' · ' || j.company as label, count(a.id) as n
        from public.jobs j join public.applications a on a.job_id = j.id
        group by j.id, j.title, j.company
        order by count(a.id) desc limit 8
      ) r),
    'daily', (
      select json_agg(json_build_object(
        'day', d::date,
        'applications', (select count(*) from public.applications a where a.created_at::date = d::date),
        'signups', (select count(*) from public.profiles p where p.role = 'seeker' and p.created_at::date = d::date)
      ) order by d)
      from generate_series(current_date - 13, current_date, interval '1 day') d)
  ) into result;
  return result;
end;
$$;
revoke all on function public.team_dashboard_stats() from public, anon;
grant execute on function public.team_dashboard_stats() to authenticated;
