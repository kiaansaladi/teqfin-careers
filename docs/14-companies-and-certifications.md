# Companies and Certifications (managed in the Team dashboard)

Everything visitors see on the **Companies** and **Certifications** pages is now entered through the website.

| What | Where | Who can change it |
|---|---|---|
| Jobs | Team dashboard → Jobs | Staff and admins |
| Companies (public Companies page) | Team dashboard → Companies | Staff and admins add, edit, show/hide. Only admins delete. |
| Certifications (Certifications page + job filters) | Team dashboard → Certifications | Admins only. Staff can view the list. |

## Companies
- Add a company with its industry, locations, website and a one-line description.
- **Hide** takes it off the public page without deleting it. Its jobs still show on the jobs list.
- When someone publishes a job for a company that isn't in the list yet, the company is added automatically (shown).
  Add the description later.
- Jobs are linked to a company by name: if you rename a company, also rename it on its jobs.

## Certifications
- Each certification has a group (e.g. Cybersecurity), issuer, level, a "why it matters" line and the official link.
- **Certifications page**: Shown / Hidden. **Job filters**: Used / Not used (also controls the tick boxes in the job form).
- Click the Shown/Used badges to switch them quickly.

## Database
Run `supabase/13_companies_and_certifications.sql` once in Supabase → SQL Editor (test project first, live before merging).
It creates both lists and fills them with what the website showed before, so nothing disappears.
Until it is run, the website keeps using the old built-in lists.
