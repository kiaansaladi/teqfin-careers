-- TEQFIN Careers: step 10 = security tidy-up (clears Supabase "Security Advisor" warnings).
-- Run this whole file ONCE in Supabase > SQL Editor. It is safe to run again.
--
-- These functions only ever run automatically (as triggers) when a row is saved or an
-- account is created. Nobody needs to call them directly through the website's API,
-- so direct access is switched off. The triggers keep working exactly as before.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.team_tasks_guard() from public, anon, authenticated;
revoke all on function public.outreach_companies_guard() from public, anon, authenticated;

-- Note: public.my_role() must stay callable by everyone (including visitors who are not
-- signed in), because the jobs security rules use it. It only ever returns the caller's
-- own role, so it reveals nothing.
