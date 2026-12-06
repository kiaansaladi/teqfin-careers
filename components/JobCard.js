"use client";

import Link from "next/link";
import { logoStyle, initials } from "../lib/data";
import { jobPath } from "../lib/jobs";

// Labels for the optional job details (filled in once the job filters database step has been run).
const WORK_STYLE = { "on-site": "On-site", hybrid: "Hybrid", remote: "Remote" };
const LEVEL = { junior: "Junior", mid: "Mid-level", senior: "Senior", lead: "Lead", manager: "Manager", head: "Head of", ciso: "CISO / Director" };

// "AED 15,000 – 25,000" as written by the team, or built from the AED numbers if only those are set.
function salaryText(j) {
  if (j.salary) return j.salary;
  const k = (n) => `${Math.round(n / 1000)}k`;
  if (j.salary_min && j.salary_max) return `AED ${k(j.salary_min)} – ${k(j.salary_max)}`;
  if (j.salary_min) return `AED ${k(j.salary_min)}+`;
  if (j.salary_max) return `Up to AED ${k(j.salary_max)}`;
  return "";
}

// One job as a card. `featured` makes it the bigger, highlighted version.
export default function JobCard({ job: j, featured, isSaved, onToggleSave }) {
  const salary = salaryText(j);
  const certs = j.certifications || [];
  const href = jobPath(j);

  return (
    <article className={featured ? "job-card is-featured" : "job-card"}>
      <div className="job-card-top">
        <div className="job-icon" aria-hidden="true" style={logoStyle(j.company)}>{initials(j.company)}</div>
        <div className="job-card-head">
          <h3><Link className="job-link job-card-link" href={href}>{j.title}</Link></h3>
          <p className="company">{j.company}</p>
        </div>
        <button
          type="button"
          className={isSaved ? "save-icon on" : "save-icon"}
          onClick={onToggleSave}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Unsave ${j.title}` : `Save ${j.title}`}
          title={isSaved ? "Saved" : "Save job"}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <ul className="job-card-facts">
        <li>
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="10" r="2.5" fill="currentColor" /></svg>
          {j.location}
        </li>
        {salary && (
          <li className="job-card-salary">
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="2.5" fill="currentColor" /></svg>
            {salary}
          </li>
        )}
      </ul>

      <p className="tags">
        {j.work_mode && WORK_STYLE[j.work_mode] && <span>{WORK_STYLE[j.work_mode]}</span>}
        <span>{j.type}</span>
        {j.seniority && LEVEL[j.seniority] && <span>{LEVEL[j.seniority]}</span>}
        {j.visa_sponsored && <span className="visa">Visa sponsored</span>}
        {certs.slice(0, 3).map((c) => <span key={c} className="cert-tag">{c}</span>)}
      </p>

      {featured && j.skills?.length > 0 && <p className="skills">{j.skills.slice(0, 4).join(" · ")}</p>}

      <div className="job-card-foot">
        <span className="muted">{j.posted}</span>
        <Link className="job-card-cta" href={href} aria-hidden="true" tabIndex={-1}>
          View job <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
