# Companies & outreach tracker

The **Outreach** tab in the Team dashboard (`/admin`) is the shared list of companies and staffing firms
that hire for FinTech and cybersecurity roles in India, the UAE and the GCC, and where each conversation stands.
It replaces scattered spreadsheets, so nobody contacts the same firm twice.

## Using it
- **Add company**: name, type (company or staffing firm), country, city, FinTech / Cyber, website,
  contact person, and who in the team is handling it. A company can only be added once per country.
- **Status** can be changed straight from the list: To contact → Contacted → Follow up → Interested → Partner ✓ (or Not interested).
  Moving a company out of "To contact" fills in today as the last contacted date.
- Set a **Next follow-up** date: when it's due, the date turns red and a reminder shows at the top.
- The counters at the top double as filters. You can also filter by country, sector, status and who is handling it, or search.
- **Download list (CSV)** exports what's on screen, for Excel or for the boss.

## Who can do what
Staff and admins can see, add and update every company. Only the person who added a company, or an admin, can delete it.
Job seekers and visitors cannot see this list.

## Database
Run `supabase/09_outreach.sql` once in Supabase → SQL Editor, after `08_team_tasks.sql`
(test project first, live only after approval). Until then the tab shows a friendly message.
