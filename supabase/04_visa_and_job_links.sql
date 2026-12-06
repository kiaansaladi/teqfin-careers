-- TEQFIN Careers: step 4 = "UAE Visa Jobs" filter and links to the original job posting.
-- Run this whole file ONCE in Supabase > SQL Editor. It is safe to run again.

alter table public.jobs add column if not exists visa_sponsored boolean not null default false;

-- Mark some of the made-up sample jobs as visa sponsored, so the filter has something to show.
update public.jobs set visa_sponsored = true
where visa_sponsored = false
  and company in ('Example Digital Tech','Example Cyber Labs','Sample Cloud Services','Example Risk Analytics','Demo Digital Wallet');

-- Link to the original job posting (for jobs the team finds on other websites).
-- When set, the Apply button sends people to this link.
alter table public.jobs add column if not exists apply_url text;
alter table public.jobs drop constraint if exists jobs_apply_url_is_web_link;
alter table public.jobs add constraint jobs_apply_url_is_web_link
  check (apply_url is null or apply_url ~* '^https?://');
