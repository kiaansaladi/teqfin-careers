-- TEQFIN Careers: jobs table (step 1). Run this whole file in Supabase > SQL Editor.

create table if not exists public.jobs (
  id bigint generated always as identity primary key,
  title text not null,
  company text not null,
  location text not null,
  type text not null default 'Full-time',
  salary text,
  category text not null check (category in
    ('cybersecurity','fintech','ai-data','cloud-devops','software','grc')),
  skills text[] not null default '{}',
  status text not null default 'published' check (status in ('draft','published')),
  created_at timestamptz not null default now()
);

alter table public.jobs enable row level security;

-- Anyone may READ published jobs. Nobody can write from the browser yet.
drop policy if exists "public can read published jobs" on public.jobs;
create policy "public can read published jobs"
  on public.jobs for select
  using (status = 'published');

-- Table permission for the browser roles (read only)
grant usage on schema public to anon, authenticated;
grant select on table public.jobs to anon, authenticated;

-- Sample jobs (all companies are made up)
insert into public.jobs (title, company, location, type, salary, category, skills, created_at) values
('Cybersecurity Analyst (SOC)','Example Digital Tech','Dubai','Full-time','AED 12,000 – 18,000','cybersecurity','{"SIEM","Incident response","Security+"}', now() - interval '2 hours'),
('FinTech Product Manager','Sample FinTech Solutions','Abu Dhabi','Full-time','AED 20,000 – 30,000','fintech','{"Payments","Product roadmap","Agile"}', now() - interval '4 hours'),
('IT Risk & Compliance Specialist','Demo Payments Group','Dubai','Full-time','AED 16,000 – 24,000','grc','{"ISO 27001","CISA","Risk assessment"}', now() - interval '5 hours'),
('Penetration Tester','Example Cyber Labs','Dubai','Full-time','AED 15,000 – 25,000','cybersecurity','{"OSCP","Web security","Burp Suite"}', now() - interval '8 hours'),
('Cloud Security Engineer','Sample Cloud Services','Abu Dhabi','Full-time','AED 22,000 – 32,000','cloud-devops','{"AWS","Kubernetes","Terraform"}', now() - interval '1 day'),
('Payments Backend Developer','Demo Pay Technologies','Dubai','Full-time','AED 18,000 – 28,000','fintech','{"Node.js","APIs","PostgreSQL"}', now() - interval '1 day 3 hours'),
('Machine Learning Engineer (Fraud)','Example Risk Analytics','Dubai','Full-time','AED 24,000 – 35,000','ai-data','{"Python","Fraud detection","MLOps"}', now() - interval '2 days'),
('DevOps Engineer','Sample Bank Technology','Sharjah','Contract','AED 14,000 – 20,000','cloud-devops','{"CI/CD","Docker","Linux"}', now() - interval '2 days 4 hours'),
('Full Stack Developer','Demo Digital Wallet','Dubai','Full-time','AED 15,000 – 22,000','software','{"React","Node.js","Cloud"}', now() - interval '3 days'),
('GRC Analyst','Example Assurance Partners','Riyadh','Full-time','SAR 15,000 – 22,000','grc','{"NESA/IA","Policy","Audit"}', now() - interval '3 days 5 hours'),
('Data Engineer','Sample Insights','Abu Dhabi','Full-time','AED 17,000 – 26,000','ai-data','{"SQL","ETL","Spark"}', now() - interval '4 days'),
('Application Security Engineer','Demo Secure Apps','Doha','Full-time','QAR 18,000 – 28,000','cybersecurity','{"OWASP","SAST/DAST","DevSecOps"}', now() - interval '5 days');
