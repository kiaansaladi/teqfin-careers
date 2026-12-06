# 7. Troubleshooting

## The confirmation or password-reset link opens "localhost" and does not load

The email link points to `localhost` when Supabase does not know the live address.
Fix it in **Supabase → Authentication → URL Configuration**:
- Site URL: `https://teqfin-careers.vercel.app`
- Redirect URLs: add `https://teqfin-careers.vercel.app/**`

Then request a new email (old links keep the wrong address).

## Emails are not arriving

- Ask the person to check spam / junk.
- Supabase's built-in email sender only sends a handful of emails per hour and is meant for testing,
  so emails can be late or dropped. This is why **Confirm email** is turned off for sign-ups.
- Password-reset emails still depend on it. If one does not arrive, wait a while and try once more
  rather than clicking many times (each click uses up the hourly allowance).
- The proper fix is a real email provider (see [Roadmap](08-roadmap.md)).

## Someone cannot sign in

- Check the email address is the one they signed up with and try **Forgot password**.
- If they see "Email not confirmed", they signed up while Confirm email was still on. An admin can open
  **Supabase → Authentication → Users**, find them, and confirm the user (ask Kiaan, Rathan or Bharani).
- If they used to see **Manage jobs** and now do not, check their role on the **Team** tab.
- New role not showing? Refresh the page, or sign out and back in.
- Try a private / incognito window to rule out an old session in the browser.

## "The AI tools are switched off right now"

This means the server has no working Claude API key:
- `ANTHROPIC_API_KEY` has not been added in Vercel yet (current situation), **or**
- it was added but the site was not **redeployed** afterwards, **or**
- the key was deleted or disabled in the Anthropic Console.

See [AI Career Tools](05-ai-tools.md) for how to switch them on.

Other AI messages:

| Message | Meaning |
|---|---|
| "The AI tools have reached their budget for now" | The prepaid credit has run out. Add credit in the Anthropic Console. |
| "You have used the AI tools 20 times today" | That person hit the daily limit. It resets over the next 24 hours. |
| "The AI is busy right now" | Too many requests at once. Try again in a minute. |
| "AI tools are being set up" | The usage log is missing: run `supabase/05_ai_and_dashboard.sql`. |
| "Please sign in to use the AI tools" | The visitor is not signed in. |

## "The website is not connected to Supabase yet"

The Supabase variables are missing in Vercel. Add `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_ANON_KEY` (see [Setup and runbook](04-setup-runbook.md)) and redeploy.

## I changed a setting in Vercel but nothing happened

Environment variable changes only apply after a **redeploy**. Also check you changed the real project,
**teqfin-careers**, not the stray **teqfin-careers-v2**.
