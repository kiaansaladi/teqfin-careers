// Unsubscribe link in every job alert email: /api/alerts/unsubscribe?token=...
// GET shows a confirm button (so email scanners that open links can't unsubscribe people by accident).
// POST removes the alert. Email apps' own "Unsubscribe" button also uses POST (one-click unsubscribe).

import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function page(title, body, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${title} | TEQFIN Careers</title></head>
<body style="margin:0;background:#f4f5fb;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#141a3a">
<main style="max-width:460px;margin:60px auto;background:#fff;border:1px solid #e3e6f3;border-radius:14px;padding:28px">
<h1 style="font-size:1.4rem;margin:0 0 12px">${title}</h1>${body}
<p style="margin-top:20px"><a href="/" style="color:#7c4dff;font-weight:600">Go to TEQFIN Careers</a></p></main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

function token(req) {
  const t = new URL(req.url).searchParams.get("token") || "";
  return UUID.test(t) ? t : null;
}

export async function GET(req) {
  const t = token(req);
  if (!t) return page("Link not valid", "<p>This unsubscribe link is not complete. Please copy the whole link from the email.</p>", 400);
  return page(
    "Stop this job alert?",
    `<p>You will no longer get emails for this alert. Your other alerts and your account are not affected.</p>
<form method="post" action="/api/alerts/unsubscribe?token=${t}">
<button style="font:inherit;font-weight:600;background:#7c4dff;color:#fff;border:0;border-radius:8px;padding:12px 22px;cursor:pointer">Unsubscribe</button></form>`
  );
}

export async function POST(req) {
  const t = token(req);
  if (!t) return page("Link not valid", "<p>This unsubscribe link is not complete.</p>", 400);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return page("Please try again later", "<p>Unsubscribing is not available right now.</p>", 503);
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await db.from("job_alerts").delete().eq("unsubscribe_token", t);
  if (error) {
    console.error("Unsubscribe failed:", error.message);
    return page("Please try again later", "<p>Something went wrong. Please try again in a moment.</p>", 500);
  }
  return page("You’re unsubscribed", "<p>You won’t get emails for this alert any more.</p>");
}
