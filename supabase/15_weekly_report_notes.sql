-- TEQFIN Careers: step 15 = notes on the weekly report.
-- Run this whole file ONCE in Supabase > SQL Editor. It is safe to run again.
--
-- Admins can write one overall note for each week, plus one note per team member for that week.
-- Only admins can see or change these notes (the weekly report is an admin-only page).
-- Staff, job seekers and visitors cannot see them.

create table if not exists public.weekly_notes (
  id bigint generated always as identity primary key,
  week_start date not null,                                          -- the Monday of the week
  about_user uuid references public.profiles(id) on delete cascade,  -- empty = the overall note for the week
  body text not null check (length(btrim(body)) > 0 and length(body) <= 5000),
  updated_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One overall note per week, and one note per person per week.
create unique index if not exists weekly_notes_one_per_week
  on public.weekly_notes (week_start, coalesce(about_user, '00000000-0000-0000-0000-000000000000'::uuid));

alter table public.weekly_notes enable row level security;

drop policy if exists "admins manage weekly notes" on public.weekly_notes;
create policy "admins manage weekly notes"
  on public.weekly_notes for all
  using (public.my_role() = 'admin')
  with check (public.my_role() = 'admin');

revoke all on table public.weekly_notes from anon, authenticated;
grant select, insert, delete on table public.weekly_notes to authenticated;
grant update (body) on table public.weekly_notes to authenticated;

-- Record who last changed a note and when (cannot be faked from the browser).
create or replace function public.weekly_notes_stamp()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_by := auth.uid();
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_at := now();
  end if;
  return new;
end;
$$;
revoke all on function public.weekly_notes_stamp() from public, anon, authenticated;

drop trigger if exists weekly_notes_stamp on public.weekly_notes;
create trigger weekly_notes_stamp
  before insert or update on public.weekly_notes
  for each row execute function public.weekly_notes_stamp();
