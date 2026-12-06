// Sends the job alert emails. Vercel runs this once a day (see vercel.json "crons").
//
// It stays switched off (does nothing) until these are set in Vercel > Settings > Environment Variables:
//   CRON_SECRET                any long random text; Vercel sends it with each scheduled run
//   SUPABASE_SERVICE_ROLE_KEY  Supabase > Project Settings > API keys > secret key (server only, never NEXT_PUBLIC_)
//   RESEND_API_KEY             Resend > API Keys
//   ALERTS_FROM_EMAIL          e.g. "TEQFIN Careers <alerts@yourdomain.com>" (domain verified in Resend)
// Optional: ALERTS_MAX_PER_RUN (default 90, to stay under Resend's free 100 emails a day).

import { createClient } from "@supabase/supabase-js";
import { categories } from "../../../../lib/data";
import { jobMatches, describeAlert } from "../../../../lib/filters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const json = (body, status = 200) => Response.json(body, { status });
const HOUR = 3600 * 1000;
const catLabels = Object.fromEntries(categories.map((c) => [c.id, c.label]));

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function isDue(alert, now) {
  if (!alert.last_sent_at) return true;
  const gap = now - new Date(alert.last_sent_at).getTime();
  return alert.frequency === "weekly" ? gap > 6.5 * 24 * HOUR : gap > 20 * HOUR;
}

function emailHtml({ jobs, summary, site, unsubscribeUrl }) {
  const rows = jobs
    .map(
      (j) => `
      <tr><td style="padding:14px 0;border-top:1px solid #e3e6f3">
        <a href="${esc(`${site}/jobs/${j.id}`)}" style="font-size:16px;font-weight:700;color:#5b35d5;text-decoration:none">${esc(j.title)}</a>
        <div style="color:#6b7394;font-size:14px;margin-top:2px">${esc(j.company)} · ${esc(j.location)}${j.salary ? ` · ${esc(j.salary)}` : ""}</div>
        ${j.certifications?.length ? `<div style="font-size:13px;color:#8a5300;margin-top:4px">Certifications: ${esc(j.certifications.join(", "))}</div>` : ""}
      </td></tr>`
    )
    .join("");
  return `<!doctype html><html><body style="margin:0;background:#f4f5fb;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#141a3a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid #e3e6f3;border-radius:12px;padding:24px">
    <tr><td><div style="font-size:20px;font-weight:800">TEQFIN Careers</div>
      <p style="margin:12px 0 4px">${jobs.length} new ${jobs.length === 1 ? "job matches" : "jobs match"} your alert:</p>
      <p style="margin:0 0 8px;font-weight:600">${esc(summary)}</p></td></tr>
    ${rows}
    <tr><td style="padding-top:18px;border-top:1px solid #e3e6f3;font-size:12px;color:#6b7394">
      You get this because you set up a job alert on TEQFIN Careers.
      <a href="${esc(`${site}/account#alerts`)}" style="color:#5b35d5">Manage alerts</a> ·
      <a href="${esc(unsubscribeUrl)}" style="color:#5b35d5">Unsubscribe</a>
    </td></tr>
  </table></td></tr></table></body></html>`;
}

function emailText({ jobs, summary, site, unsubscribeUrl }) {
  return [
    `${jobs.length} new job(s) match your TEQFIN Careers alert: ${summary}`,
    "",
    ...jobs.map((j) => `${j.title} - ${j.company}, ${j.location}\n${site}/jobs/${j.id}\n`),
    `Manage alerts: ${site}/account#alerts`,
    `Unsubscribe: ${unsubscribeUrl}`,
  ].join("\n");
}

export async function GET(req) {
  // 1. Only Vercel's scheduler (or someone with the secret) may run this.
  const secret = process.env.CRON_SECRET;
  if (!secret) return json({ status: "switched off", reason: "CRON_SECRET is not set" }, 503);
  if (req.headers.get("authorization") !== `Bearer ${secret}`) return json({ error: "Not allowed" }, 401);

  const missing = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY", "ALERTS_FROM_EMAIL"].filter(
    (k) => !process.env[k]
  );
  if (missing.length) return json({ status: "switched off", missing });

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const site = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
  const maxPerRun = Math.min(Number(process.env.ALERTS_MAX_PER_RUN) || 90, 100); // Resend sends up to 100 per batch
  const now = Date.now();

  // 2. Alerts that are due.
  const { data: allAlerts, error: alertsError } = await db
    .from("job_alerts")
    .select("id, user_id, filters, frequency, unsubscribe_token, last_sent_at, created_at")
    .order("last_sent_at", { ascending: true, nullsFirst: true });
  if (alertsError) return json({ error: alertsError.message }, 500);
  const due = allAlerts.filter((a) => isDue(a, now));
  if (!due.length) return json({ status: "ok", due: 0, sent: 0 });

  // 3. Their email addresses.
  const userIds = [...new Set(due.map((a) => a.user_id))];
  const { data: profiles, error: profilesError } = await db.from("profiles").select("id, email").in("id", userIds);
  if (profilesError) return json({ error: profilesError.message }, 500);
  const emailOf = Object.fromEntries(profiles.map((p) => [p.id, p.email]));

  // 4. Jobs published since the oldest alert window (at most 30 days back).
  const sinceOf = (a) => new Date(a.last_sent_at || a.created_at).getTime();
  const oldest = Math.max(Math.min(...due.map(sinceOf)), now - 30 * 24 * HOUR);
  const { data: jobs, error: jobsError } = await db
    .from("jobs")
    .select("id, title, company, location, salary, category, skills, certifications, salary_min, salary_max, seniority, work_mode, visa_sponsored, created_at")
    .eq("status", "published")
    .gt("created_at", new Date(oldest).toISOString())
    .order("created_at", { ascending: false });
  if (jobsError) return json({ error: jobsError.message }, 500);

  // 5. Build one email per alert that has new matching jobs.
  const emails = [];
  const processed = [];
  for (const a of due) {
    if (emails.length >= maxPerRun) break; // the rest wait until tomorrow
    processed.push(a.id);
    const to = emailOf[a.user_id];
    if (!to) continue;
    const matches = jobs.filter((j) => new Date(j.created_at).getTime() > sinceOf(a) && jobMatches(j, a.filters)).slice(0, 15);
    if (!matches.length) continue;
    const summary = describeAlert(a.filters, catLabels);
    const unsubscribeUrl = `${site}/api/alerts/unsubscribe?token=${a.unsubscribe_token}`;
    const parts = { jobs: matches, summary, site, unsubscribeUrl };
    emails.push({
      from: process.env.ALERTS_FROM_EMAIL,
      to: [to],
      subject: `${matches.length} new ${matches.length === 1 ? "job" : "jobs"}: ${summary}`.slice(0, 150),
      html: emailHtml(parts),
      text: emailText(parts),
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
  }

  // 6. Send (one request for up to 100 emails), then remember when each alert was handled.
  if (emails.length) {
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(emails),
    });
    if (!res.ok) {
      const detail = await res.text();
      console.error("Resend error", res.status, detail);
      return json({ error: "Sending failed", status: res.status, detail: detail.slice(0, 500) }, 502);
    }
  }
  const { error: updateError } = await db
    .from("job_alerts")
    .update({ last_sent_at: new Date(now).toISOString() })
    .in("id", processed);
  if (updateError) console.error("Could not update alerts:", updateError.message);

  return json({ status: "ok", due: due.length, processed: processed.length, sent: emails.length });
}
