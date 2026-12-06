# 14. Email job alerts

Job seekers who are signed in can click **“Email me new jobs like these”** above the job list.
That saves their current search and filters (category, keywords, location, certification, seniority,
work style, salary, visa) as an **alert**. Once a day, at **8 AM UAE time**, the site emails each person
the new jobs that match. People manage their alerts under **My account → Job alerts** (daily or weekly,
or delete), and every email has an **Unsubscribe** link that works without signing in.

Alerts stay **switched off** until the steps below are done. Nothing is emailed before that.

## What you need

| Thing | Why | Cost |
| --- | --- | --- |
| Your own domain name (e.g. `teqfincareers.com`) | Email services won't send from `vercel.app`. Also nicer for Google and for sharing. | about $10–15 a year |
| A **Resend** account (resend.com) | Sends the emails | Free up to 100 emails a day / 3,000 a month. Pro is $20 a month for 50,000. |

## One-time setup (about 30 minutes)

1. **Buy the domain** (Vercel → Domains → Buy, or any registrar). In Vercel → teqfin-careers → Settings →
   Domains, add it so the site opens on it.
2. **Create a Resend account** at resend.com and choose **Domains → Add domain**. Use a sub-domain such as
   `mail.yourdomain.com`. Resend shows 3–4 DNS records; add them where the domain is managed
   (Vercel → Domains → your domain → DNS records). Wait until Resend shows **Verified** (minutes to a few hours).
3. In Resend, **API Keys → Create API key** with "Sending access". Copy it (shown once).
4. In Supabase → **teqfinv22** (live) → Project Settings → **API keys**, copy the **secret** (service role) key.
   It can read everything, so only paste it into Vercel, never anywhere else.
5. In Vercel → teqfin-careers → Settings → **Environment Variables**, add for **Production**:
   - `RESEND_API_KEY` = the Resend key
   - `SUPABASE_SERVICE_ROLE_KEY` = the Supabase secret key
   - `ALERTS_FROM_EMAIL` = `TEQFIN Careers <alerts@mail.yourdomain.com>`
   - `CRON_SECRET` = any long random text (e.g. from a password generator)
   - `NEXT_PUBLIC_SITE_URL` = `https://www.yourdomain.com`
6. Run `supabase/07_job_alerts.sql` on the database (test first, then live), merge the pull request, and redeploy.

For testing on a **preview** link, add the same variables for **Preview** using the **test** database's
secret key (teqfin-careers-test), so tests never touch real job seekers.

## Running it by hand (to test)

Vercel only runs the daily schedule on the live site. To send the alerts immediately, open a terminal and run
(with your preview or live address and the `CRON_SECRET` you chose):

```
curl -H "Authorization: Bearer YOUR_CRON_SECRET" https://YOUR-ADDRESS/api/alerts/send
```

The answer says how many alerts were due and how many emails were sent, or which setting is still missing.

## Limits and good practice

- At most **90 emails per day** by default (Resend free plan allows 100). Change with `ALERTS_MAX_PER_RUN`
  after upgrading Resend. Alerts not sent today go out the next day.
- At most **10 alerts per person**, and at most 15 jobs per email.
- Only signed-in people can create alerts, so every address belongs to a real account.
- The same Resend account can later send the sign-up and password emails too
  (Supabase → Authentication → Emails → SMTP settings), which fixes the unreliable built-in mailer.
