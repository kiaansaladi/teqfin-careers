# Team tasks board

The **Tasks** tab is the first thing staff and admins see when they open the Team dashboard (`/admin`).
It replaces "this week's duties" lists in chat: each duty becomes a task with an owner and a due date.

## Using it
- **Add task**: write what needs doing, pick who does it, a due date and a priority.
- **My tasks** (default view) shows only what is assigned to you. Switch to **Everyone's tasks** or pick a colleague to see theirs.
- Change the status with the drop-down: **To do → In progress → Done**. Finished tasks are hidden unless you tick **Show finished tasks**.
- **Add update** leaves a short progress note (e.g. "Called 3 firms, 1 interested") that everyone can read.
- Overdue tasks are marked in red.

## Who can do what
| | Staff | Admin |
|---|---|---|
| See all team tasks | ✓ | ✓ |
| Add a task (for anyone in the team) | ✓ | ✓ |
| Change status / add update on a task assigned to them | ✓ | ✓ |
| Edit or delete a task | only tasks they created | any task |

Job seekers and visitors cannot see tasks at all. Tasks can only be assigned to staff or admins.

## Database
Run `supabase/08_team_tasks.sql` once in Supabase → SQL Editor (test project first, live only after approval).
Until it is run, the Tasks tab shows a friendly message instead of an error.

## Example tasks for this week
- Hire 2 interns / freshers in India (owner: HR)
- Hire 1 employee in Dubai (owner: HR)
- Collect KYC documents and send offer letters to existing employees (owner: HR). Keep the documents in the company HR drive, not on the website.
- Draft leave policy, 6-month holiday calendar and work tracking policy
- Update your LinkedIn profile (one task per person)
- Build the list of FinTech / cyber hiring companies in India and the UAE, and reach out

## Who can assign tasks

Only admins can give a task to someone else or change who a task is assigned to.
Staff can add tasks for themselves, and update the status and note on tasks assigned to them.
This rule needs `supabase/16_admin_only_task_assign.sql` to be run once.
