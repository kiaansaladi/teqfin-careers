-- TEQFIN Careers: step 9 = companies & outreach tracker.
-- Run this whole file ONCE in Supabase > SQL Editor, after 08_team_tasks.sql.
-- It is safe to run again.
--
-- A shared list of companies and staffing firms that hire in FinTech / cybersecurity
-- (India, UAE and the rest of the GCC), with who is contacting them, how, and where it stands.
-- Only staff and admins can see or change it. Anyone in the team can add and update a company;
-- only the person who added it, or an admin, can delete it.

create table if not exists public.outreach_companies (
  id bigint generated always as identity primary key,
  name text not null check (length(trim(name)) between 1 and 200),
  country text not null default 'UAE' check (country in ('India','UAE','Saudi Arabia','Qatar','Bahrain','Kuwait','Oman','Other')),
  city text check (length(city) <= 100),
  sector text not null default 'both' check (sector in ('fintech','cyber','both')),
  company_type text not null default 'employer' check (company_type in ('employer','staffing')),
  website text check (length(website) <= 500),
  contact_name text check (length(contact_name) <= 200),
  contact_role text check (length(contact_role) <= 200),
  contact_email text check (length(contact_email) <= 320),
  contact_phone text check (length(contact_phone) <= 50),
  channel text check (channel in ('email','phone','in_person','linkedin')),
  status text not null default 'to_contact'
    check (status in ('to_contact','contacted','follow_up','interested','partner','not_interested')),
  last_contacted date,
  next_follow_up date,
  owner uuid references public.profiles(id) on delete set null,
  notes text check (length(notes) <= 4000),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- The same company can't be added twice for the same country.
create unique index if not exists outreach_companies_unique_name
  on public.outreach_companies (lower(trim(name)), country);
create index if not exists outreach_companies_owner_idx on public.outreach_companies (owner, status);
alter table public.outreach_companies enable row level security;

drop policy if exists "team reads outreach" on public.outreach_companies;
create policy "team reads outreach"
  on public.outreach_companies for select
  using (public.my_role() in ('staff','admin'));

drop policy if exists "team adds outreach" on public.outreach_companies;
create policy "team adds outreach"
  on public.outreach_companies for insert
  with check (public.my_role() in ('staff','admin') and created_by = auth.uid());

drop policy if exists "team updates outreach" on public.outreach_companies;
create policy "team updates outreach"
  on public.outreach_companies for update
  using (public.my_role() in ('staff','admin'))
  with check (public.my_role() in ('staff','admin'));

drop policy if exists "creator or admin deletes outreach" on public.outreach_companies;
create policy "creator or admin deletes outreach"
  on public.outreach_companies for delete
  using (public.my_role() = 'admin' or (public.my_role() = 'staff' and created_by = auth.uid()));

revoke all on table public.outreach_companies from anon, authenticated;
grant select, insert, delete on table public.outreach_companies to authenticated;
grant update (name, country, city, sector, company_type, website, contact_name, contact_role,
  contact_email, contact_phone, channel, status, last_contacted, next_follow_up, owner, notes)
  on table public.outreach_companies to authenticated;

create or replace function public.outreach_companies_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.owner is not null
     and (tg_op = 'INSERT' or new.owner is distinct from old.owner)
     and not exists (select 1 from public.profiles p where p.id = new.owner and p.role in ('staff','admin')) then
    raise exception 'The owner must be a TEQFIN team member.';
  end if;
  if tg_op = 'UPDATE' then
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.updated_at := now();
  end if;
  return new;
end;
$$;
revoke all on function public.outreach_companies_guard() from public, anon, authenticated;
drop trigger if exists outreach_companies_guard on public.outreach_companies;
create trigger outreach_companies_guard
  before insert or update on public.outreach_companies
  for each row execute function public.outreach_companies_guard();
