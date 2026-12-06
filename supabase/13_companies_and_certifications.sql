-- TEQFIN Careers: step 13 = Companies and Certifications are managed from the Team dashboard.
-- Run this whole file ONCE in Supabase > SQL Editor. It is safe to run again
-- (it never duplicates or overwrites entries that already exist).
--
-- Who can do what:
--   Companies (public Companies page): staff and admins add, edit and hide; only admins delete.
--   Certifications (public Certifications page + the job filter list): only admins add, edit, hide and delete.
--   Everyone (also visitors who are not signed in) can read published companies and all certifications.

-- 1. Companies -------------------------------------------------------------------------
create table if not exists public.employers (
  id bigint generated always as identity primary key,
  name text not null check (length(trim(name)) between 1 and 200),
  about text check (length(about) <= 2000),
  industry text not null default 'both' check (industry in ('cyber','fintech','both','it')),
  locations text check (length(locations) <= 300),
  website text check (website is null or website ~* '^https?://'),
  status text not null default 'published' check (status in ('published','hidden')),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists employers_unique_name on public.employers (lower(trim(name)));
alter table public.employers enable row level security;

drop policy if exists "anyone reads published companies" on public.employers;
create policy "anyone reads published companies"
  on public.employers for select
  using (status = 'published' or public.my_role() in ('staff','admin'));

drop policy if exists "team adds companies" on public.employers;
create policy "team adds companies"
  on public.employers for insert
  with check (public.my_role() in ('staff','admin') and created_by = auth.uid());

drop policy if exists "team edits companies" on public.employers;
create policy "team edits companies"
  on public.employers for update
  using (public.my_role() in ('staff','admin'))
  with check (public.my_role() in ('staff','admin'));

drop policy if exists "admins delete companies" on public.employers;
create policy "admins delete companies"
  on public.employers for delete
  using (public.my_role() = 'admin');

revoke all on table public.employers from anon, authenticated;
grant select on table public.employers to anon, authenticated;
grant insert, delete on table public.employers to authenticated;
grant update (name, about, industry, locations, website, status) on table public.employers to authenticated;

-- 2. Certifications --------------------------------------------------------------------
create table if not exists public.certifications (
  id bigint generated always as identity primary key,
  name text not null check (length(trim(name)) between 1 and 200),
  area text not null default 'Cybersecurity' check (length(trim(area)) between 1 and 100),
  issuer text check (length(issuer) <= 200),
  level text check (length(level) <= 200),
  why text check (length(why) <= 1000),
  url text check (url is null or url ~* '^https?://'),
  show_on_page boolean not null default true,
  use_in_filters boolean not null default true,
  sort_order int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists certifications_unique_name on public.certifications (lower(trim(name)));
alter table public.certifications enable row level security;

drop policy if exists "anyone reads certifications" on public.certifications;
create policy "anyone reads certifications"
  on public.certifications for select
  using (true);

drop policy if exists "admins add certifications" on public.certifications;
create policy "admins add certifications"
  on public.certifications for insert
  with check (public.my_role() = 'admin');

drop policy if exists "admins edit certifications" on public.certifications;
create policy "admins edit certifications"
  on public.certifications for update
  using (public.my_role() = 'admin')
  with check (public.my_role() = 'admin');

drop policy if exists "admins delete certifications" on public.certifications;
create policy "admins delete certifications"
  on public.certifications for delete
  using (public.my_role() = 'admin');

revoke all on table public.certifications from anon, authenticated;
grant select on table public.certifications to anon, authenticated;
grant insert, delete on table public.certifications to authenticated;
grant update (name, area, issuer, level, why, url, show_on_page, use_in_filters, sort_order)
  on table public.certifications to authenticated;

-- 3. Keep "last changed" dates right.
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  return new;
end;
$$;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
drop trigger if exists employers_touch on public.employers;
create trigger employers_touch before update on public.employers
  for each row execute function public.touch_updated_at();
drop trigger if exists certifications_touch on public.certifications;
create trigger certifications_touch before update on public.certifications
  for each row execute function public.touch_updated_at();

-- 4. Starting content, so nothing disappears from the website ---------------------------
-- Every company that has a published job today gets a company entry (the team can add details later).
insert into public.employers (name, created_by)
select distinct on (lower(trim(company))) trim(company), null
from public.jobs
where status = 'published' and length(trim(coalesce(company, ''))) > 0
order by lower(trim(company))
on conflict do nothing;

-- The certifications that were on the Certifications page and in the job filters.
insert into public.certifications (name, area, issuer, level, why, url, show_on_page, use_in_filters, sort_order) values
  ('CompTIA Security+', 'Cybersecurity', 'CompTIA', 'Entry level', 'Common first certification for SOC analyst and security support roles.', 'https://www.comptia.org/certifications/security', true, true, 10),
  ('Certified Ethical Hacker (CEH)', 'Cybersecurity', 'EC-Council', 'Intermediate', 'Often listed in security analyst and ethical hacking job ads.', 'https://www.eccouncil.org/train-certify/certified-ethical-hacker-ceh/', true, false, 20),
  ('OSCP', 'Cybersecurity', 'OffSec', 'Advanced, hands-on', 'A respected practical exam for penetration testers.', 'https://www.offsec.com/courses/pen-200/', true, true, 30),
  ('CISSP', 'Cybersecurity', 'ISC2', 'Advanced (needs 5 years’ experience)', 'Asked for in senior security engineer, architect and manager roles.', 'https://www.isc2.org/certifications/cissp', true, true, 40),
  ('CISA', 'IT Governance, Risk & Compliance', 'ISACA', 'Intermediate', 'The standard for IT audit roles in banks and audit firms.', 'https://www.isaca.org/credentialing/cisa', true, true, 10),
  ('CISM', 'IT Governance, Risk & Compliance', 'ISACA', 'Advanced', 'For security managers and GRC leads.', 'https://www.isaca.org/credentialing/cism', true, true, 20),
  ('ISO/IEC 27001 Lead Implementer / Lead Auditor', 'IT Governance, Risk & Compliance', 'Accredited training bodies, e.g. PECB', 'Intermediate', 'Useful for ISO 27001 and UAE IA/NESA compliance projects.', 'https://pecb.com/', true, false, 30),
  ('AWS Certified Security – Specialty', 'Cloud & DevOps', 'Amazon Web Services', 'Advanced', 'For cloud security engineers working on AWS.', 'https://aws.amazon.com/certification/certified-security-specialty/', true, false, 10),
  ('Microsoft Azure Administrator (AZ-104)', 'Cloud & DevOps', 'Microsoft', 'Intermediate', 'For engineers running systems on Microsoft Azure.', 'https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/', true, false, 20),
  ('Certified Kubernetes Administrator (CKA)', 'Cloud & DevOps', 'The Linux Foundation / CNCF', 'Intermediate, hands-on', 'For DevOps and platform engineering roles.', 'https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/', true, false, 30),
  ('PCI Professional (PCIP)', 'FinTech, AI & Data', 'PCI Security Standards Council', 'Intermediate', 'For payments security and compliance roles.', 'https://www.pcisecuritystandards.org/', true, false, 10),
  ('Google Cloud Professional Data Engineer', 'FinTech, AI & Data', 'Google Cloud', 'Advanced', 'For data engineering roles building data pipelines.', 'https://cloud.google.com/learn/certification/data-engineer', true, false, 20),
  -- Job filter list (shown in the filters and the job form; not on the Certifications page until an admin ticks it)
  ('CEH', 'Cybersecurity', 'EC-Council', null, null, null, false, true, 50),
  ('CySA+', 'Cybersecurity', 'CompTIA', null, null, null, false, true, 60),
  ('CCSP', 'Cybersecurity', 'ISC2', null, null, null, false, true, 70),
  ('GIAC (GSEC / GCIH)', 'Cybersecurity', 'GIAC', null, null, null, false, true, 80),
  ('OSEP / OSWE', 'Cybersecurity', 'OffSec', null, null, null, false, true, 90),
  ('CRTP', 'Cybersecurity', 'Altered Security', null, null, null, false, true, 100),
  ('CRISC', 'IT Governance, Risk & Compliance', 'ISACA', null, null, null, false, true, 40),
  ('CGEIT', 'IT Governance, Risk & Compliance', 'ISACA', null, null, null, false, true, 50),
  ('ISO 27001 Lead Auditor', 'IT Governance, Risk & Compliance', null, null, null, null, false, true, 60),
  ('ISO 27001 Lead Implementer', 'IT Governance, Risk & Compliance', null, null, null, null, false, true, 70),
  ('CIPP/E', 'IT Governance, Risk & Compliance', 'IAPP', null, null, null, false, true, 80),
  ('CDPSE', 'IT Governance, Risk & Compliance', 'ISACA', null, null, null, false, true, 90),
  ('AWS Security Specialty', 'Cloud & DevOps', 'Amazon Web Services', null, null, null, false, true, 40),
  ('Azure Security Engineer (AZ-500)', 'Cloud & DevOps', 'Microsoft', null, null, null, false, true, 50),
  ('Google Cloud Security Engineer', 'Cloud & DevOps', 'Google Cloud', null, null, null, false, true, 60),
  ('CCNP Security', 'Cloud & DevOps', 'Cisco', null, null, null, false, true, 70),
  ('CFA', 'Finance & FinTech', 'CFA Institute', null, null, null, false, true, 10),
  ('FRM', 'Finance & FinTech', 'GARP', null, null, null, false, true, 20),
  ('CAMS', 'Finance & FinTech', 'ACAMS', null, null, null, false, true, 30),
  ('ACCA', 'Finance & FinTech', 'ACCA', null, null, null, false, true, 40),
  ('CPA', 'Finance & FinTech', null, null, null, null, false, true, 50),
  ('CIA', 'Finance & FinTech', 'The IIA', null, null, null, false, true, 60),
  ('PMP', 'Other', 'PMI', null, null, null, false, true, 10),
  ('ITIL', 'Other', 'PeopleCert / Axelos', null, null, null, false, true, 20)
on conflict do nothing;
