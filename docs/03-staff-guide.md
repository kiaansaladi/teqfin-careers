# 3. Staff guide

This page is for **staff and admins**. Sign in, then click **Manage jobs** at the top of the site.
The team area has these tabs: **Overview**, **Jobs**, **Applications**, and (admins only) **Team**.

## Add a job

1. Open the **Jobs** tab and click **+ Add job**.
2. Fill in the form:

| Field | What to put |
|---|---|
| Job title | e.g. "Senior SOC Analyst (L2)" |
| Company | The employer's name |
| Location | e.g. Dubai, Abu Dhabi, Riyadh |
| Salary | Optional, written as text, e.g. "AED 15,000 – 22,000" |
| Job type | Full-time, Part-time, Contract, Internship or Remote |
| Category | Cybersecurity, FinTech, AI & Data, Cloud & DevOps, Software Development, or IT Governance / Risk & Compliance |
| Skills | Separate with commas, e.g. "SIEM, Incident response, Security+" |
| Description | What the job involves and what is required |
| Original job link | Optional. The web address where you found the job (must start with `http://` or `https://`) |
| Employer sponsors the UAE work visa | Tick it if the visa is sponsored. The job then shows under **UAE Visa Jobs** |
| Visibility | **Published** (shown on the website) or **Draft** (hidden, only staff can see it) |

3. Click **Save job**.

### About the "Original job link"

Use it for jobs the team finds on other websites (for example an employer's careers page).
When it is filled in, the **Apply** button sends the job seeker to that link instead of our own
application form. That means **those applications will not appear in our Applications tab**,
because the person applies on the other website.
Leave it empty if you want people to apply through TEQFIN Careers with their CV.

## Edit a job

On the **Jobs** tab, click **Edit** next to the job, change what you need, and click **Save job**.

## Feature a job

The home page shows up to **6 featured jobs** as big highlighted cards above the other jobs.

- In **Team dashboard → Jobs**, click **Feature** next to a job (or tick **Featured job** when editing it).
  A ★ Featured badge appears next to its title. Click **Unfeature** to take it off.
- If no job is featured, the row shows the **3 newest jobs** instead, titled "Newest jobs".
- The row is hidden while a visitor is searching or filtering, so their results stay easy to read.
- Needs `supabase/12_featured_jobs.sql` to have been run once. Until then the Featured tick box is greyed out.

## Hide a job (preferred) or delete it

- **Hide** takes the job off the website but keeps it, and keeps all its applications.
  Click **Publish** later to put it back. Use this when a job is filled, expired or paused.
- **Delete** removes the job for good. **It also deletes every application for that job.**
  It cannot be undone, and there are no automatic backups on our current Supabase plan.

**Always hide rather than delete.** Only delete a job that was added by mistake and has no
applications, and ask an admin first.

## Review applicants

1. Open the **Applications** tab. You can also click the applicant number next to a job on the
   **Jobs** tab to see only that job's applicants.
2. Filter by job or by status if needed.
3. For each applicant you can see their name, email, phone, cover letter, and an **Open CV** button.
   CVs are stored privately: only staff, admins and the applicant themselves can open them.
4. Change the **Status** drop-down as you progress them. The applicant sees the same status under **My account**:

| Status | Meaning |
|---|---|
| New | Just applied |
| Being reviewed | We are looking at it |
| Shortlisted | Moving forward |
| Not selected | Not going ahead |
| Hired | Got the job |

Handle CVs with care: they contain personal information. Do not download them to shared folders
or forward them outside the team.

## Overview charts

The **Overview** tab is the team dashboard. It shows:

- **Live jobs**: how many jobs are published right now
- **Applications**: total, and how many this week
- **Job seekers signed up**: total, and how many this week (team accounts are not counted)
- **AI tool uses**: this week
- **Applications per day** and **New job seekers per day**: the last 14 days
- **Live jobs by category**
- **Most applied-for jobs**: the top 8

## Demo jobs

The live database holds made-up demo jobs (fictional companies) so the site does not look empty.
Their descriptions end with "(Demo listing created for the TEQFIN Careers preview.)". Hide them once
real jobs are posted. An admin can remove them all at once later; see `supabase/demo_jobs.sql`.
