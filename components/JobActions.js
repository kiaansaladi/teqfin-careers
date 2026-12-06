"use client";

import Link from "next/link";
import { useMyJobs } from "../lib/useMyJobs";

// Save / Apply / AI match buttons on a job's own page.
export default function JobActions({ job }) {
  const { saved, applied, toggleSaved } = useMyJobs();
  const isSaved = saved.includes(job.id);
  const canApply = job.source === "database";

  return (
    <div className="job-actions">
      {canApply &&
        (job.apply_url ? (
          <a className="btn primary" href={job.apply_url} target="_blank" rel="noopener noreferrer">
            Apply on company website <span className="ext" aria-hidden="true">↗</span>
          </a>
        ) : applied.includes(job.id) ? (
          <span className="applied big">Applied ✓</span>
        ) : (
          <Link className="btn primary" href={`/apply?job=${job.id}`}>Apply now</Link>
        ))}
      <button
        className={isSaved ? "btn outline dark on" : "btn outline dark"}
        onClick={() => toggleSaved(job.id)}
        aria-pressed={isSaved}
      >
        {isSaved ? "Saved ✓" : "Save job"}
      </button>
      {canApply && (
        <Link className="match-link" href={`/ai-tools?tool=match&job=${job.id}`}>Check my AI match %</Link>
      )}
    </div>
  );
}
