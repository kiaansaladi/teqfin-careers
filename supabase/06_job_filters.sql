-- TEQFIN Careers: step 6 = filters for certifications, salary (AED), seniority and remote / hybrid / on-site.
--
-- RUN ON THE TEST DATABASE (teqfin-careers-test) FIRST. Only run on the live database (teqfinv22)
-- after the team has tested the preview and approved it, and BEFORE merging the pull request.
-- Run the whole file once in Supabase > SQL Editor. It only adds columns; nothing is deleted.
-- It is safe to run again.

-- 1. New columns (all optional, so existing jobs keep working)
alter table public.jobs add column if not exists certifications text[] not null default '{}';
alter table public.jobs add column if not exists salary_min integer;  -- AED per month
alter table public.jobs add column if not exists salary_max integer;  -- AED per month
alter table public.jobs add column if not exists seniority text;
alter table public.jobs add column if not exists work_mode text;

-- 2. Rules so only sensible values are saved
alter table public.jobs drop constraint if exists jobs_salary_range_ok;
alter table public.jobs add constraint jobs_salary_range_ok check (
  (salary_min is null or salary_min >= 0) and
  (salary_max is null or salary_max >= 0) and
  (salary_min is null or salary_max is null or salary_min <= salary_max)
);
alter table public.jobs drop constraint if exists jobs_seniority_ok;
alter table public.jobs add constraint jobs_seniority_ok check (
  seniority is null or seniority in ('junior','mid','senior','lead','manager','head','ciso')
);
alter table public.jobs drop constraint if exists jobs_work_mode_ok;
alter table public.jobs add constraint jobs_work_mode_ok check (
  work_mode is null or work_mode in ('on-site','hybrid','remote')
);

-- 3. Fill in what we can from the existing jobs (only where still empty)

-- Salary: copy the numbers out of text like "AED 15,000 – 25,000" (AED jobs only).
update public.jobs
set salary_min = nullif(regexp_replace((regexp_match(salary, '([0-9][0-9,]*)'))[1], ',', '', 'g'), '')::integer,
    salary_max = nullif(regexp_replace(coalesce(
                   (regexp_match(salary, '[0-9][0-9,]*\s*(?:–|—|-|to)\s*([0-9][0-9,]*)'))[1],
                   (regexp_match(salary, '([0-9][0-9,]*)'))[1]), ',', '', 'g'), '')::integer
where salary_min is null and salary_max is null
  and salary ~* '^\s*AED\s*[0-9]';

-- Certifications: pick known certifications out of the skills list (e.g. "OSCP", "CISA (preferred)").
update public.jobs j
set certifications = sub.certs
from (
  select id, array_agg(distinct c order by c) as certs
  from public.jobs,
       unnest(skills) as s,
       unnest(array['CISSP','CISM','CISA','CRISC','CGEIT','OSCP','CEH','CCSP','CFA','FRM','CAMS','ACCA','CPA','PMP','ITIL','CRTP']) as c
  where s ~* ('^' || c || '\M')
  group by id
) sub
where j.id = sub.id and j.certifications = '{}';
update public.jobs
set certifications = array_append(certifications, 'CompTIA Security+')
where 'Security+' = any(skills) and not ('CompTIA Security+' = any(certifications));

-- Remote jobs: jobs whose "Job type" was set to "Remote".
update public.jobs set work_mode = 'remote' where work_mode is null and type = 'Remote';

-- 4. Made-up sample and demo jobs only: give them a level and work style so the filters have
--    something to show. Real jobs are not touched; staff set these in /admin.
update public.jobs
set seniority = case
      when title ~* 'intern|junior|graduate' then 'junior'
      when title ~* 'head|director' then 'head'
      when title ~* 'manager|officer' then 'manager'
      when title ~* 'lead|principal' then 'lead'
      when title ~* 'senior' then 'senior'
      else 'mid' end,
    work_mode = coalesce(work_mode, (array['on-site','hybrid','remote'])[(id % 3) + 1])
where seniority is null
  and (description like '%(Demo listing created for the TEQFIN Careers preview.)%'
       or company ~ '^(Example|Sample|Demo) ');

-- Demo jobs only: a few typical certifications, so the certification filter has something to show.
update public.jobs
set certifications = case
      when title ~* 'SOC|Cybersecurity Analyst' then array['CompTIA Security+','CEH']
      when title ~* 'Cloud Security' then array['CCSP','AWS Security Specialty']
      when title ~* 'Risk & Compliance Manager' then array['CISM','CRISC','ISO 27001 Lead Auditor']
      when title ~* 'Privacy' then array['CIPP/E']
      when title ~* 'Threat Intelligence|Forensics' then array['GIAC (GSEC / GCIH)']
      when title ~* 'Application Security' then array['OSEP / OSWE']
      when title ~* 'Network Security' then array['CCNP Security']
      when title ~* 'FinTech Product|Payments Product' then array['CAMS']
      when title ~* 'Fraud' then array['CAMS']
      else certifications end
where certifications = '{}'
  and (description like '%(Demo listing created for the TEQFIN Careers preview.)%'
       or company ~ '^(Example|Sample|Demo) ');
