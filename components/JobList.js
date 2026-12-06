"use client";

import Link from "next/link";
import { useMyJobs } from "../lib/useMyJobs";

export default function JobList({ jobs, total, onReset, source }) {
  const { saved, applied, toggleSaved: toggle } = useMyJobs();
  const canApply = source === "database";

  return (
    <section className="panel jobs" id="jobs" aria-labelledby="jobs-title">
      <div className="panel-head">
        <h2 id="jobs-title">Latest Jobs in UAE &amp; GCC</h2>
        <span className="muted">{jobs.length} of {total}</span>
      </div>
      <p className={source === "database" ? "src ok" : "src"}>
        {source === "database" && "Data source: Supabase database"}
        {source === "sample" && "Data source: sample data in the code (Supabase not connected)"}
        {source === "error" && "Data source: sample data (Supabase could not be read, see the browser console)"}
      </p>

      {jobs.length === 0 ? (
        <div className="empty">
          <p>No jobs match your search.</p>
          <button className="btn outline small dark" onClick={onReset}>Clear search and filters</button>
        </div>
      ) : (
        <ul className="job-list">
          {jobs.map((j) => (
            <li key={j.id} className="job">
              <div className="job-icon" aria-hidden="true">{j.title.charAt(0)}</div>
              <div className="job-body">
                <h3>{j.title}</h3>
                <p className="company">{j.company}</p>
                <p className="tags">
                  <span>{j.location}</span>
                  <span>{j.type}</span>
                  <span>{j.salary}</span>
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
                  (applied.includes(j.id) ? (
                    <span className="applied">Applied ✓</span>
                  ) : (
                    <Link className="save apply" href={`/apply?job=${j.id}`}>Apply</Link>
                  ))}
                <span className="muted">{j.posted}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
