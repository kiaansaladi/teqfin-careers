# 1. Overview

## What the site is

TEQFIN Careers is a curated jobs portal for **cybersecurity, FinTech and wider IT roles in the UAE and GCC**.
"Curated" means our team picks and posts the jobs; employers do not post them directly.

**Live address:** https://teqfin-careers.vercel.app

## What visitors can do

- Search and filter jobs by category (Cybersecurity, FinTech, AI & Data, Cloud & DevOps,
  Software Development, IT Governance / Risk & Compliance) and by keyword.
- Use the **UAE Visa Jobs** filter to see jobs where the employer sponsors the work visa.
- Browse the **Companies**, **Certifications** and **Resources** pages.
- Create an account, then:
  - save jobs to come back to later,
  - apply for a job with a CV (PDF or Word, up to 5 MB) and follow the application under **My account**,
  - use the **AI Career Tools** (job match score, skill gap analysis, certification advice, CV writer).

## What it is built with

| Part | Service | What it does for us |
|---|---|---|
| Website | **Next.js** (a website framework) hosted on **Vercel** | Shows the pages, runs the AI tools on the server |
| Data | **Supabase** | Accounts and sign-in, jobs, saved jobs, applications, private CV storage, AI usage log |
| AI | **Anthropic Claude API** (model Claude Haiku 5.5) | Powers the AI Career Tools |
| Code | **GitHub** repository `kiaansaladi/teqfin-careers` | Keeps every version of the code |

When someone changes the code on GitHub and it is merged into the main branch, Vercel automatically
builds the new version and puts it live within a few minutes.

> **Which Vercel project is the real one?** The live site is the Vercel project **teqfin-careers**.
> There is also a stray project called **teqfin-careers-v2**. It is **not** the real site. Do not
> change its settings or point people to it. Ask before deleting it.

## Where things are in the code (for reference)

| Folder / file | What is in it |
|---|---|
| `app/` | The pages of the site (home, sign in, account, admin, AI tools, etc.) |
| `app/admin/page.js` | The team area ("Manage jobs") |
| `app/api/ai/route.js` | The server code that talks to the Claude API |
| `components/` | Building blocks shared by pages (navigation bar, job list, dashboard charts) |
| `lib/content.js` | Text for the Certifications and Resources pages |
| `lib/aiTools.js` | The AI tools' questions, the AI model and the daily limit |
| `supabase/` | Database setup scripts (see [Setup and runbook](04-setup-runbook.md)) |

If the website is not connected to Supabase (for example on a developer's laptop with no settings),
it shows a few sample jobs and switches accounts off.
