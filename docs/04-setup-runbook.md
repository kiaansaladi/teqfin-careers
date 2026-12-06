# 4. Setup and runbook

This page explains how the site was set up, so it can be checked, repaired or rebuilt.
**Never paste keys or passwords into this document or any chat.**

## Supabase: database scripts

The database is set up by running the files in the `supabase/` folder in **Supabase → SQL Editor**,
**in this order**. Open the file on GitHub, copy all of it, paste it into a new SQL Editor query, and click **Run**.
Files 02 to 05 are safe to run again if you are unsure whether they ran.

| Order | File | What it does |
|---|---|---|
| 1 | `schema.sql` | Creates the **jobs** table and adds 12 sample jobs. Anyone can read published jobs. Run this one only once on a new database, or the sample jobs are added twice. |
| 2 | `02_accounts_and_roles.sql` | Creates a **profile** for every account with a role (job seeker, staff, admin), the rule that only admins change roles, and lets staff add, edit and delete jobs. Adds job description fields. |
| 3 | `03_saved_jobs_and_applications.sql` | Creates **saved jobs** and **applications**, and a private file store called `cvs` for CVs (PDF or Word, up to 5 MB). |
| 4 | `04_visa_and_job_links.sql` | Adds the **visa sponsored** flag and the **original job link** to jobs. |
| 5 | `05_ai_and_dashboard.sql` | Adds the **AI usage log** (for the 20-a-day limit) and the numbers behind the **Overview** dashboard. |
| (extra) | `demo_jobs.sql` | 30 made-up demo jobs. Already added to the live database on 6 Dec 2026. Do not run it again. |

### Making the first admin

After the scripts, create your own account on the website, then run this **one line** in the SQL Editor
(with your own email):

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

From then on, give access from the **Team** tab instead (see [Roles and team](02-roles-and-team.md)).

## Supabase: URL configuration

In **Supabase → Authentication → URL Configuration**:

- **Site URL**: `https://teqfin-careers.vercel.app`
- **Redirect URLs**: add `https://teqfin-careers.vercel.app/**`

Without this, links in sign-up and password-reset emails point to `localhost` and do not open.

## Supabase: "Confirm email" is turned off

In **Supabase → Authentication → Sign In / Providers → Email**, **Confirm email** is turned **off**.
New users can sign in straight away without clicking a link in an email.

Why: Supabase's built-in email sender is only meant for testing. It sends very few emails per hour,
and emails were arriving late or not at all, so people could not finish signing up.

What this means: we do not check that an email address really belongs to the person.
**Plan:** set up a proper email provider (see [Roadmap](08-roadmap.md)), then turn **Confirm email** back on.
Password-reset emails still use the built-in sender, so they can be slow until then.

## Vercel: environment variables

In **Vercel → project teqfin-careers → Settings → Environment Variables**:

| Name | What it is | Where to find it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | The address of our Supabase project | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase's public ("anon") key. Safe to be seen by browsers, because the database rules protect the data | Supabase → Project Settings → API |
| `ANTHROPIC_API_KEY` | The secret key for the Claude API. Stays on the server only. **Not added yet** | Anthropic Console → API Keys |

Each Supabase variable is set **twice**: the **Production** value points at the live project and the
**Preview** value points at the test project. See [The test database](09-test-database.md).

Rules:

- Never put the Supabase **service_role** key in Vercel or anywhere in the website. It bypasses all security.
- Never rename `ANTHROPIC_API_KEY` to start with `NEXT_PUBLIC_`: that would send it to every visitor's browser.
- **After adding or changing any variable, redeploy**: Vercel → Deployments → the latest one → **⋯ → Redeploy**.
  The site only picks up new values on a new deployment.

## Running the site on your own computer (developers)

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the Supabase values.
3. `npm run dev` and open http://localhost:3000

Without the Supabase values the site still runs, showing sample jobs with accounts switched off.
