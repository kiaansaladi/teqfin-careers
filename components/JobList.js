"use client";

import { useEffect, useState } from "react";
import { useMyJobs } from "../lib/useMyJobs";
import JobCard from "./JobCard";

const PAGE = 9; // cards shown before "Show more"

// featured: big cards on top (only when nobody is searching or filtering).
// featuredIsPicked: true when the team marked them as Featured, false when they are just the newest jobs.
export default function JobList({ jobs, total, onReset, source, visaOnly, onVisaOnly, company, onClearCompany, featured = [], featuredIsPicked = false }) {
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
      {source === "error" && (
        <p className="src">Showing sample jobs: the live job list could not be loaded right now.</p>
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
