# 6. Safe way to make changes

The live site is used by real job seekers, so every change follows the same steps.

## Changing the website (code)

1. **Pull request (PR).** Every change is made on a separate branch on GitHub and opened as a pull request.
   Nothing goes straight onto the main branch.
2. **Preview link.** Vercel automatically builds a **preview** version of each pull request and posts a
   link on the PR (it looks like `teqfin-careers-git-….vercel.app`). The live site is not affected.
3. **Team test.** Someone from the team opens the preview link and tries the change: sign in, search,
   add a job, apply, whatever the change touches.
4. **Merge.** When it works, an admin merges the pull request. Vercel puts it live in a few minutes.
5. **If something goes wrong**, Vercel can switch back to the previous version:
   Vercel → Deployments → pick the last good one → **⋯ → Promote to Production** (or "Instant Rollback").

> **Important today:** the preview links currently use the **same live Supabase database** as the real
> site. Anything you do while testing a preview (adding jobs, applying, changing roles) is real.
> Use clearly named test jobs, set them to **Draft**, and hide them afterwards.

### Planned: a separate test database

We plan to create a second, free Supabase project used only for testing. Vercel would give preview
deployments the test project's address and key, and production would keep the live ones
(Vercel lets you set different environment variable values for "Preview" and "Production").
Testing would then never touch real data.

## Changing the database

- **Never edit the live database directly** (no typing into tables in Supabase's Table Editor, and no
  ad-hoc SQL), except the documented one-line "make the first admin" step.
- Database changes are written as a new numbered file in `supabase/` (e.g. `06_….sql`), reviewed in a
  pull request, tried on the test database when we have one, and only then run on live.
- **Ask before any delete**: jobs, accounts, CV files, applications, or whole projects (Supabase or Vercel).

## Backups

- **Today:** we are on Supabase's **free plan, which has no automatic backups**. If data is deleted, it is gone.
- **Planned:** a **weekly export** of the database (jobs, profiles, applications) kept somewhere safe and private.
- **Later:** Supabase's paid (Pro) plan includes **daily backups** that can be restored from the dashboard.
  Worth it once real applications start coming in.

Until backups exist, the "hide, don't delete" rule matters even more.
