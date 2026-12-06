"use client";

import Link from "next/link";
import { useMyJobs } from "../lib/useMyJobs";
import AlertButton from "./AlertButton";
import { logoStyle, initials } from "../lib/data";
import { CERTIFICATIONS, SENIORITY, WORK_MODES, SALARY_STEPS, labelFor, salaryRange } from "../lib/filters";
import { jobPath } from "../lib/jobs";

const k = (n) => `${n / 1000}k`;

function FilterBar({ filters, onFilter, onClearFilters }) {
  const active = filters.cert || filters.level || filters.mode || filters.smin || filters.smax;
  return (
    <div className="filter-bar" role="group" aria-label="Filter jobs">
      <label>
        <span>Certification</span>
        <select value={filters.cert} onChange={(e) => onFilter("cert", e.target.value)}>
          <option value="">Any</option>
          {CERTIFICATIONS.map((g) => (
            <optgroup key={g.group} label={g.group}>
              {g.items.map((c) => <option key={c} value={c}>{c}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <label>
        <span>Seniority</span>
        <select value={filters.level} onChange={(e) => onFilter("level", e.target.value)}>
          <option value="">Any level</option>
          {SENIORITY.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
      </label>
      <label>
        <span>Work style</span>
        <select value={filters.mode} onChange={(e) => onFilter("mode", e.target.value)}>
          <option value="">Any</option>
          {WORK_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </label>
      <label>
        <span>Salary from <small>(AED/month)</small></span>
        <select value={filters.smin || ""} onChange={(e) => onFilter("smin", e.target.value)}>
          <option value="">Any</option>
          {SALARY_STEPS.filter((n) => !filters.smax || n <= filters.smax).map((n) => <option key={n} value={n}>{k(n)}</option>)}
        </select>
      </label>
      <label>
        <span>Salary to <small>(AED/month)</small></span>
        <select value={filters.smax || ""} onChange={(e) => onFilter("smax", e.target.value)}>
          <option value="">Any</option>
          {SALARY_STEPS.filter((n) => !filters.smin || n >= filters.smin).map((n) => <option key={n} value={n}>{k(n)}</option>)}
        </select>
      </label>
      {active ? (
        <button className="link" onClick={onClearFilters}>Clear filters</button>
      ) : null}
      {(filters.smin || filters.smax) ? (
        <p className="muted filter-note">Salary filter shows jobs with a salary in AED only.</p>
      ) : null}
    </div>
  );
}

export default function JobList({ jobs, total, onReset, source, visaOnly, onVisaOnly, company, onClearCompany, filters, onFilter, onClearFilters, alertFilters }) {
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
      <FilterBar filters={filters} onFilter={onFilter} onClearFilters={onClearFilters} />
      {source === "database" && <AlertButton key={JSON.stringify(alertFilters)} filters={alertFilters} />}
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
                  {j.work_mode && <span className={`mode-${j.work_mode}`}>{labelFor(WORK_MODES, j.work_mode)}</span>}
                  <span>{j.type}</span>
                  {j.seniority && <span>{labelFor(SENIORITY, j.seniority)}</span>}
                  {j.salary ? <span>{j.salary}</span> : salaryRange(j) && <span>{salaryRange(j)}</span>}
                  {j.visa_sponsored && <span className="visa">Visa sponsored</span>}
                </p>
                <p className="skills">{j.skills.join(" · ")}</p>
                {j.certifications?.length > 0 && (
                  <p className="certs"><span className="sr">Required certifications: </span>{j.certifications.map((c) => <span key={c}>{c}</span>)}</p>
                )}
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
