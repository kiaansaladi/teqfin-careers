# TEQFIN Careers

Job portal for IT, Cybersecurity and FinTech jobs in the UAE and GCC.
Without Supabase keys the site shows sample jobs and accounts are switched off.

## Run on your computer
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your Supabase keys (optional)
3. `npm run dev`
4. Open http://localhost:3000

## Database setup (Supabase)
Run these files in Supabase > SQL Editor, in order:
1. `supabase/schema.sql` (jobs table and sample jobs)
2. `supabase/02_accounts_and_roles.sql` (accounts, roles, team job management)
3. `supabase/03_saved_jobs_and_applications.sql` (saved jobs, applications, private CV storage)
4. `supabase/04_visa_and_job_links.sql` (UAE visa sponsored flag, link to the original job posting)
5. `supabase/05_helpdesk_role.sql` (view-only helpdesk role)

In Supabase > Authentication > URL Configuration, set Site URL to the live site address and add `https://<your-site>/**` under Redirect URLs, so email links go to the live site.

Then create your own account on the website and make it admin by running, in the SQL Editor:
`update public.profiles set role = 'admin' where email = 'you@example.com';`

## Roles
- **Job seeker**: everyone who signs up. Can save jobs, apply with a CV and follow applications at `/account`.
- **Helpdesk**: can see all jobs, applications and CVs at `/admin`, but cannot change anything.
- **Staff**: can add, edit, hide and delete jobs, and review applications and CVs, at `/admin`.
- **Admin**: staff, plus can make other accounts staff or admin (Team tab at `/admin`).

## Content
Certifications and Resources pages are written in `lib/content.js`.
