import { ImageResponse } from "next/og";
import { getPublishedJob, idFromSlug } from "../../../../lib/jobs";
import { logoStyle, initials } from "../../../../lib/data";
import { SENIORITY, WORK_MODES, labelFor, salaryRange } from "../../../../lib/filters";

// The picture shown when one job's link is shared on WhatsApp, LinkedIn, X, etc.
// Address: /jobs/4-penetration-tester/share-image (the job page points to it in its share tags).
const size = { width: 1200, height: 630 };

function cut(text = "", max) {
  const t = String(text).replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t;
}

function Brand() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <div style={{ width: 56, height: 56, borderRadius: 14, background: "linear-gradient(135deg, #7c4dff, #3d7bff)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 800 }}>T</div>
      <div style={{ fontSize: 34, fontWeight: 800 }}>TEQFIN Careers</div>
    </div>
  );
}

function card(children) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: "64px 72px", background: "linear-gradient(135deg, #141a3a 0%, #2a1d6b 100%)", color: "#fff", fontFamily: "sans-serif" }}>
        <Brand />
        {children}
      </div>
    ),
    {
      ...size,
      // Let sharing apps and Vercel keep the picture for an hour, so it is not redrawn on every share.
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" },
    }
  );
}

export async function GET(_request, { params }) {
  const { slug } = await params;
  let job = null;
  try {
    job = await getPublishedJob(idFromSlug(slug));
  } catch {
    job = null; // database hiccup: fall back to the general card below
  }

  if (!job) {
    return card(
      <div style={{ display: "flex", flexDirection: "column", marginTop: 90 }}>
        <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.15 }}>IT, Cybersecurity &amp; FinTech Jobs in the UAE</div>
        <div style={{ fontSize: 32, color: "#c9cdee", marginTop: 24 }}>Hand-picked roles, AI job matching and career tools.</div>
      </div>
    );
  }

  const salary = job.salary?.trim() || salaryRange(job);
  const title = cut(job.title, 70);
  const tags = [
    job.work_mode && labelFor(WORK_MODES, job.work_mode),
    job.type,
    job.seniority && labelFor(SENIORITY, job.seniority),
    job.visa_sponsored && "Visa sponsored",
  ].filter(Boolean).slice(0, salary ? 3 : 4); // one row only
  const logo = logoStyle(job.company);

  return card(
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "flex-end" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <div style={{ width: 88, height: 88, borderRadius: 20, background: logo.background, color: logo.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 800 }}>
          {initials(job.company) || "?"}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 36, fontWeight: 700 }}>{cut(job.company, 40)}</div>
          <div style={{ fontSize: 30, color: "#c9cdee", marginTop: 4 }}>{cut(job.location, 40)}</div>
        </div>
      </div>
      <div style={{ fontSize: title.length > 28 ? 56 : 70, fontWeight: 800, lineHeight: 1.1, marginTop: 28 }}>{title}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 32 }}>
        {salary && (
          <div style={{ display: "flex", fontSize: 34, fontWeight: 800, background: "#3ddc97", color: "#0b2a1d", padding: "10px 24px", borderRadius: 999 }}>{cut(salary, 40)}</div>
        )}
        {tags.map((t) => (
          <div key={t} style={{ display: "flex", fontSize: 28, background: "rgba(255,255,255,0.12)", padding: "10px 22px", borderRadius: 999 }}>{t}</div>
        ))}
      </div>
    </div>
  );
}
