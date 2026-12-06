"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "teqfin:savedJobs";

function readSaved() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return []; // storage blocked or corrupt value
  }
}

export default function JobList({ jobs, total, onReset, source }) {
  // Start empty so the server render and first client render match,
  // then load from localStorage after mount.
  const [saved, setSaved] = useState([]);

  useEffect(() => {
    setSaved(readSaved());
  }, []);

  function toggle(id) {
    setSaved((s) => {
      const next = s.includes(id) ? s.filter((x) => x !== id) : [...s, id];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // storage unavailable (private mode, quota): keep in-memory state
      }
      return next;
    });
  }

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
                <span className="muted">{j.posted}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
