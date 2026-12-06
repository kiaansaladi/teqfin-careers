# 9. The test database

Since 6 Dec 2026 the site has **two** Supabase projects (databases):

| Supabase project | Used by | What's in it |
|---|---|---|
| **teqfinv22** (live) | The real site, https://teqfin-careers.vercel.app | Real accounts, jobs, applications and CVs |
| **teqfin-careers-test** (test) | **Preview links only** (the `teqfin-careers-git-….vercel.app` links Vercel adds to each pull request) | Made-up demo jobs and test accounts only |

Both are on Supabase's **free plan** (the free plan allows two projects), so neither costs anything.

## What this means for you

- **Anything you do on a preview link happens in the test database.** Sign up, apply, add or delete
  jobs, change roles: none of it touches the live site. Try anything.
- **Anything you do on https://teqfin-careers.vercel.app is real.** That always uses the live database.
- Accounts are separate. Your live account does not exist in the test database, so on a preview link
  you **sign up again** (any email you like; it doesn't have to be real, because "Confirm email" is off
  in the test project).
- To test staff or admin features on a preview, make your test account an admin in the **test**
  project (see "Making yourself admin in the test database" below).

## How it works

Vercel gives the website two settings that say which database to use:
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
Vercel can store a **different value per environment**:

| Environment variable | Production (live site) | Preview (pull request links) |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | live project (teqfinv22) | test project (teqfin-careers-test) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | live project's public key | test project's public key |

You can see this in **Vercel → teqfin-careers → Settings → Environment Variables**: each name appears
twice, once marked **Production** and once marked **Preview**. The Preview ones have a note saying
"TEST database".

A preview only picks up these values when it is **built**. Previews built before 6 Dec 2026, 12:48 UTC
still use the live database. Any new commit on a pull request builds a fresh preview.

## How to tell which database a page is using

On the job list, the test database has the 12 original sample jobs (companies like "Example Digital Tech")
**and** the 30 demo jobs. If you see a job you know a real person posted on the live site, you are on live.

## Making yourself admin in the test database

1. Open the preview link and sign up with any email.
2. Open the **test** project's SQL Editor:
   https://supabase.com/dashboard/project/cknvdojgxdhhpgqoagwq/sql/new
   **Check that the project name at the top says `teqfin-careers-test`.**
3. Paste this one line, using the email you just signed up with, and click **Run**:

   ```sql
   update public.profiles set role = 'admin' where email = 'test@example.com';
   ```

4. Refresh the preview page.

## Changing the database structure (new `supabase/` files)

1. A new numbered file (for example `06_….sql`) is added in a pull request.
2. It is run on the **test** project first, and the pull request's preview is checked.
3. Only after the pull request is merged is the same file run on the **live** project.

## Test project settings

- **Tables**: `schema.sql`, `02` to `05` and `demo_jobs.sql` were applied on 6 Dec 2026.
- **Authentication → URL Configuration**:
  - Site URL: `https://teqfin-careers-git-main-kibbbbbay.vercel.app`
  - Redirect URLs: `https://teqfin-careers-*-kibbbbbay.vercel.app/**`
  This lets password-reset and sign-up links open on any preview link.
- **Authentication → Sign In / Providers → Email → Confirm email**: **off** (same as live).

## If you ever need to rebuild the test database

Run the files from `supabase/` in the test project's SQL Editor, in the order listed in
[Setup and runbook](04-setup-runbook.md), plus `demo_jobs.sql`. Nothing in the test database
matters, so deleting test jobs or accounts there is fine.

## Backups of the live database

Not set up yet (decided on 6 Dec 2026 to leave it for later). The free plan has no automatic backups,
so "hide, don't delete" still applies on the live site. Options for later:

- **Free:** a weekly job on GitHub that copies the live database into a separate **private** repository.
  It must never go into this website's repository, because that repository is public.
- **Paid:** Supabase Pro ($25 a month) keeps daily backups you can restore from the dashboard.
