# Daily reports and check-in / check-out

## For everyone in the team
- At the top of the Team dashboard: **Check in** when you start, **Check out** when you finish.
  Times come from the server clock and are shown in your own time zone (India or UAE).
- **Daily report** tab: before you leave, write what you did, hours, anything blocking you and tomorrow's plan.
  You can update today's report until the day ends. After sending it you can **Check out now** from the same page.
- You see only your own reports and times.

## For admins (Rathan, Bharani, Kiaan)
- **Daily report → Whole team**: everyone's report for a day, with check-in/out times. Missing reports are shown in red.
- **Attendance**: a week grid. Red times = checked in after 9:00 AM or out before 6:00 PM (local time).
  Also shows days present, late days, early days and average hours.
- **Weekly report** now also shows daily reports sent, hours reported, days checked in and late days per person.

## Privacy
Staff see a short notice that their times are recorded and visible to admins. Times are personal data:
use them to support the team, and tell the team how they will be used.

## Database
Run `supabase/14_daily_reports_and_attendance.sql` once in Supabase → SQL Editor (test project first, live before merging).
