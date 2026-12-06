import { cache } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";
import JobActions from "../../../components/JobActions";
import ShareButtons from "../../../components/ShareButtons";
import { logoStyle, initials } from "../../../lib/data";
import { SENIORITY, WORK_MODES, labelFor, salaryRange } from "../../../lib/filters";
import {
  getPublishedJob,
  idFromSlug,
  jobPath,
  jobPostingJsonLd,
  jsonForScript,
  categoryLabel,
  fallbackDescription,
} from "../../../lib/jobs";

// Always load the latest version of the job (staff may edit or hide it at any time).
export const dynamic = "force-dynamic";

// The site's own address, e.g. https://teqfin-careers.vercel.app (or the preview address while testing).
async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

// cache(): the job is loaded once per visit, even though the title and the page both need it.
const load = cache(async function load(slug) {
  const job = await getPublishedJob(idFromSlug(slug));
  if (!job) notFound();
  return job;
});

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const job = await load(slug);
  const base = await siteUrl();
  const url = base + jobPath(job);
  const title = `${job.title} at ${job.company}, ${job.location} | TEQFIN Careers`;
  // Shown under the title in WhatsApp / LinkedIn previews: salary first, then the start of the description.
  const salary = job.salary?.trim() || salaryRange(job);
  // (The automatic description already mentions the salary, so it is only added in front of a written one.)
  const written = job.description?.trim();
  const about = (written || fallbackDescription(job)).replace(/\s+/g, " ");
  const description = (written && salary ? `${salary}. ${about}` : about).slice(0, 200);
  // The job's own preview picture (title, company, location, salary). A full address, so it also works on preview links.
  const image = {
    url: `${url}/share-image`,
    width: 1200,
    height: 630,
    alt: `${job.title} at ${job.company}, ${job.location}${salary ? ` (${salary})` : ""}`,
  };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", url, title, description, siteName: "TEQFIN Careers", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

function postedOn(iso) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dubai" });
}

export default async function JobPage({ params }) {
  const { slug } = await params;
  const job = await load(slug);
  const path = jobPath(job);
  // Old or mistyped links (e.g. /jobs/4) go to the job's proper address.
  if (`/jobs/${slug}` !== path) permanentRedirect(path);

  const url = (await siteUrl()) + path;
  const shareText = `${job.title} at ${job.company} (${job.location})`;

  return (
    <>
      <Navbar />
      <main className="page wide job-page">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(jobPostingJsonLd(job, url)) }} />
        <p className="crumbs"><Link href="/#jobs">← All jobs</Link></p>

        <article className="panel job-detail">
          <header className="job-detail-head">
            <div className="job-icon big" aria-hidden="true" style={logoStyle(job.company)}>{initials(job.company)}</div>
            <div>
              <h1>{job.title}</h1>
              <p className="company">
                <Link href={`/?company=${encodeURIComponent(job.company)}#jobs`}>{job.company}</Link>
              </p>
              <p className="tags">
                <span>{job.location}</span>
                {job.work_mode && <span className={`mode-${job.work_mode}`}>{labelFor(WORK_MODES, job.work_mode)}</span>}
                <span>{job.type}</span>
                {job.seniority && <span>{labelFor(SENIORITY, job.seniority)}</span>}
                {job.salary ? <span>{job.salary}</span> : salaryRange(job) && <span>{salaryRange(job)}</span>}
                {job.category && <span>{categoryLabel(job.category)}</span>}
                {job.visa_sponsored && <span className="visa">Visa sponsored</span>}
              </p>
            </div>
          </header>

          <JobActions job={job} />

          {job.skills.length > 0 && (
            <section className="job-section">
              <h2>Skills</h2>
              <ul className="skill-chips">
                {job.skills.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </section>
          )}

          {job.certifications?.length > 0 && (
            <section className="job-section">
              <h2>Required certifications</h2>
              <p className="certs">{job.certifications.map((c) => <span key={c}>{c}</span>)}</p>
            </section>
          )}

          <section className="job-section">
            <h2>About the job</h2>
            <p className="job-text">{job.description?.trim() || fallbackDescription(job)}</p>
          </section>

          <p className="muted posted">Posted {postedOn(job.created_at)}</p>
        </article>

        <aside className="panel share-panel" aria-labelledby="share-title">
          <h2 id="share-title">Share this job</h2>
          <p className="muted">Know someone who would be a good fit? Send them the link.</p>
          <ShareButtons url={url} text={shareText} />
        </aside>
      </main>
      <Footer />
    </>
  );
}
