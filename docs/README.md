# TEQFIN Careers: team guide

These pages explain how the TEQFIN Careers website works and how the team looks after it.
They are written for people who are new to Supabase and Vercel. No coding knowledge is needed
to read them.

**Live site:** https://teqfin-careers.vercel.app

## Start here

| Page | Read it if you want to… |
|---|---|
| [1. Overview](01-overview.md) | Understand what the site is and what it is built with |
| [2. Roles and team](02-roles-and-team.md) | Know who can do what, and how to give someone access |
| [3. Staff guide](03-staff-guide.md) | Add, edit and hide jobs, and review applicants |
| [4. Setup and runbook](04-setup-runbook.md) | Set up or repair the database and hosting |
| [5. AI Career Tools](05-ai-tools.md) | Understand the AI features, their cost and their limits |
| [6. Safe way to make changes](06-safe-workflow.md) | Change the site without breaking the live version |
| [7. Troubleshooting](07-troubleshooting.md) | Fix common problems (emails, sign-in, AI switched off) |
| [8. Roadmap](08-roadmap.md) | See what we plan to build next |
| [9. The test database](09-test-database.md) | Understand why preview links don't touch live data |
| [14. Email job alerts](14-email-alerts.md) | How job alerts work and how to switch them on (Resend) |
| [15. Google sign-in](15-google-sign-in.md) | How to switch on "Continue with Google" (Google Cloud + Supabase) |

## Words you will see

- **Supabase**: the online service that stores our data: accounts, jobs, applications and CV files.
  Think of it as the website's filing cabinet.
- **Vercel**: the online service that hosts (runs) the website, so people can open it in a browser.
- **GitHub**: where the website's code is kept. Every change to the code goes through GitHub.
- **Pull request (PR)**: a proposed change to the code, waiting to be checked and accepted ("merged").
- **Deploy / redeploy**: putting the latest code live on the website.
- **Environment variable**: a setting (such as a key or address) that Vercel gives the website when it runs.
  These are kept in Vercel, never written into the code.
- **SQL**: the language used to set up and query the database. Our setup scripts are `.sql` files.

## Golden rules

1. **Never share keys or passwords** in chat, email or documents. Keys live only in Vercel and Supabase settings.
2. **Hide a job instead of deleting it.** Deleting also deletes its applications, and it cannot be undone.
3. **Do not edit the live database by hand.** Changes go through a pull request and a test first.
4. **Ask before deleting anything** (jobs, accounts, files, projects).
