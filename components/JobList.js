"use client";

import Link from "next/link";
import { useMyJobs } from "../lib/useMyJobs";
import { logoStyle, initials } from "../lib/data";
import { jobPath } from "../lib/jobs";

export default function JobList({ jobs, total, onReset, source, visaOnly, onVisaOnly, company, onClearCompany }) {
  const { saved, applied, toggleSaved: toggle } = useMyJobs();
  const canApply = source === "database";

  return (
    <section className="panel jobs" id="jobs" aria-labelledby="jobs-title">
      <div className="panel-head">
        <h2 id="jobs-title">Latest Jobs in UAE &amp; GCC</h2>
        <span className="muted">{jobs.length} of {total}</span>
      </div>
      <div className="job-filters">
        <label className="check">
          <input type="checkbox" checked={visaOnly} onChange={(e) => onVisaOnly(e.target.checked)} />
          UAE visa sponsored only
        </label>
        {company && (
          <span className="chip">
            Company: {company}
            <button aria-label={`Show all companies`} onClick={onClearCompany}>×</button>
          </span>
        )}
      </div>
      {source === "error" && (
        <p className="src">Showing sample jobs: the live job list could not be loaded right now.</p>
      )}

      {jobs.length === 0 ? (
        <div className="empty">
          <p>No jobs match your search.</p>
          <button className="btn outline small dark" onClick={onReset}>Clear search and filters</button>
        </div>
      ) : (
        <ul className="job-list">
          {jobs.map((j) => (
            <li key={j.id} className="job">
              <div className="job-icon" aria-hidden="true" style={logoStyle(j.company)}>{initials(j.company)}</div>
              <div className="job-body">
                <h3><Link className="job-link" href={jobPath(j)}>{j.title}</Link></h3>
                <p className="company">{j.company}</p>
                <p className="tags">
                  <span>{j.location}</span>
                  <span>{j.type}</span>
                  {j.salary && <span>{j.salary}</span>}
                  {j.visa_sponsored && <span className="visa">Visa sponsored</span>}
                </p>
                <p className="skills">{j.skills.join(" · ")}</p>
                {j.description && (
                  <details className="job-desc">
                    <summary>Job details</summary>
                    <p>{j.description}</p>
                  </details>
                )}
              </div>
              <div className="job-side">
                <button
                  className={saved.includes(j.id) ? "save on" : "save"}
                  onClick={() => toggle(j.id)}
                  aria-pressed={saved.includes(j.id)}
                  aria-label={saved.includes(j.id) ? `Unsave ${j.title}` : `Save ${j.title}`}
                >
                  {saved.includes(j.id) ? "Saved" : "Save"}
                </button>
                {canApply &&
                  (j.apply_url ? (
                    <a className="save apply" href={j.apply_url} target="_blank" rel="noopener noreferrer" title="Apply on the company’s website">
                      Apply <span className="ext" aria-hidden="true">↗</span>
                    </a>
                  ) : applied.includes(j.id) ? (
                    <span className="applied">Applied ✓</span>
                  ) : (
                    <Link className="save apply" href={`/apply?job=${j.id}`}>Apply</Link>
                  ))}
                {canApply && <Link className="match-link" href={`/ai-tools?tool=match&job=${j.id}`}>AI match %</Link>}
                <span className="muted">{j.posted}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
