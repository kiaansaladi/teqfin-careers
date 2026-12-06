# 2. Roles and team

Every account on the site has one of three roles.

| Role | Who | What they can do |
|---|---|---|
| **Job seeker** (visitor) | Everyone who signs up | Search jobs, save jobs, apply with a CV, follow (or withdraw) their own applications, use the AI tools |
| **Staff** | Team members who manage jobs | Everything above, plus open **Manage jobs**: add, edit, hide and delete jobs, see all applications and CVs, change application status, see the Overview charts |
| **Admin** | Team leads | Everything staff can do, plus the **Team** tab, where they change other people's roles |

People who are not signed in can only search and read jobs. Saving, applying and the AI tools need an account.

## Our team

| Person | Role |
|---|---|
| Rathan | Admin |
| Bharani | Admin |
| Kiaan | Admin |
| Pavani | Staff |
| Tejasree | Staff |
| Hemalatha | Staff |

## How to give someone access

1. Ask the person to open https://teqfin-careers.vercel.app and click **Create Account**.
   They sign up like any job seeker. (New accounts always start as Job seeker.)
2. An admin signs in and clicks **Manage jobs** at the top of the page.
3. Open the **Team** tab.
4. Find the person by name or email in the search box.
5. Change their role in the drop-down to **Staff** (or **Admin**). The change saves straight away.
6. The person may need to refresh the page or sign out and in again to see **Manage jobs**.

To remove someone's access, set their role back to **Job seeker**.

## Safety rules built into the site

- Only admins can change roles. Staff cannot see the Team tab.
- **Nobody can change their own role**, not even an admin. This stops the site being left with no
  admin by accident. To change an admin's role, another admin must do it.
- People can change their own name but never their own role.
- Job seekers can only ever see their own saved jobs, applications and CVs.
  This is enforced by the database itself ("row level security"), not only by the web pages.

## The very first admin

On a brand new database there is no admin yet, so the first one is made by hand in Supabase
(see [Setup and runbook](04-setup-runbook.md), step 4). After that, admins manage roles from the Team tab.
