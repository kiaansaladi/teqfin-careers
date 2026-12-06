"use client";

import { useEffect, useState } from "react";
import { useMyJobs } from "../lib/useMyJobs";
import JobCard from "./JobCard";
import AlertButton from "./AlertButton";
import { SENIORITY, WORK_MODES, SALARY_STEPS } from "../lib/filters";
import { useCertFilterGroups } from "../lib/certifications";

const PAGE = 9; // cards shown before "Show more"

const k = (n) => `${n / 1000}k`;

function FilterBar({ filters, onFilter, onClearFilters }) {
  const certGroups = useCertFilterGroups();
  const active = filters.cert || filters.level || filters.mode || filters.smin || filters.smax;
  return (
    <div className="filter-bar" role="group" aria-label="Filter jobs">
      <label>
        <span>Certification</span>
        <select value={filters.cert} onChange={(e) => onFilter("cert", e.target.value)}>
          <option value="">Any</option>
          {certGroups.map((g) => (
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


// featured: big cards on top (only when nobody is searching or filtering).
// featuredIsPicked: true when the team marked them as Featured, false when they are just the newest jobs.
export default function JobList({ jobs, total, onReset, source, visaOnly, onVisaOnly, company, onClearCompany, featured = [], featuredIsPicked = false, filters, onFilter, onClearFilters, alertFilters }) {
  const { saved, toggleSaved: toggle } = useMyJobs();
  const [shown, setShown] = useState(PAGE);
  // Start from the first page again whenever the search or filters change.
  useEffect(() => setShown(PAGE), [jobs]);
  const featuredIds = new Set(featured.map((j) => j.id));
  const rest = jobs.filter((j) => !featuredIds.has(j.id));

  return (
    <section className="panel jobs" id="jobs" aria-labelledby="jobs-title">
      <div className="panel-head">
        <h2 id="jobs-title">Latest Jobs in UAE &amp; GCC</h2>
        <span className="muted">{jobs.length === total ? `${total} jobs` : `${jobs.length} of ${total} jobs`}</span>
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
        <p className="src">The job list could not be loaded right now. Please refresh the page in a minute.</p>
      )}

      {featured.length > 0 && (
        <section className="featured-jobs" aria-labelledby="featured-title">
          <h3 className="jobs-sub" id="featured-title">
            {featuredIsPicked ? <><span className="star" aria-hidden="true">★</span> Featured jobs</> : "Newest jobs"}
          </h3>
          <div className="job-grid featured-grid">
            {featured.map((j) => (
              <JobCard key={j.id} job={j} featured isSaved={saved.includes(j.id)} onToggleSave={() => toggle(j.id)} />
            ))}
          </div>
        </section>
      )}

      {jobs.length === 0 ? (
        <div className="empty">
          <p>No jobs match your search.</p>
          <span>Try another keyword or city, or clear the filters.</span>
          <button className="btn outline small dark" onClick={onReset}>Clear search and filters</button>
        </div>
      ) : rest.length > 0 ? (
        <>
          {featured.length > 0 && <h3 className="jobs-sub">More jobs</h3>}
          <div className="job-grid">
            {rest.slice(0, shown).map((j) => (
              <JobCard key={j.id} job={j} isSaved={saved.includes(j.id)} onToggleSave={() => toggle(j.id)} />
            ))}
          </div>
          {rest.length > shown && (
            <div className="show-more">
              <button className="btn outline small dark" onClick={() => setShown(shown + PAGE)}>
                Show more jobs ({rest.length - shown} more)
              </button>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
