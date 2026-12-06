"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { categories } from "../lib/data";

const catLabel = Object.fromEntries(categories.map((c) => [c.id, c.label]));

function Stat({ label, value, note }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <strong>{value}</strong>
      {note && <span className="stat-note">{note}</span>}
    </div>
  );
}

// Horizontal bars: one series, value labels at the bar end.
function BarList({ title, rows, empty }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      {rows.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="hbars">
          {rows.map((r) => (
            <li key={r.label} title={`${r.label}: ${r.n}`}>
              <span className="hbar-label">{r.label}</span>
              <span className="hbar-track">
                <span className="hbar" style={{ width: `${(r.n / max) * 100}%` }} />
              </span>
              <span className="hbar-value">{r.n}</span>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}

// Vertical columns over the last 14 days: one series per chart.
function Columns({ title, days, field }) {
  const max = Math.max(1, ...days.map((d) => d[field]));
  const total = days.reduce((s, d) => s + d[field], 0);
  const fmt = (d) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return (
    <figure className="chart">
      <figcaption>{title} <span className="muted">({total} in 14 days)</span></figcaption>
      <div className="cols" role="img" aria-label={`${title}: ${days.map((d) => `${fmt(d.day)} ${d[field]}`).join(", ")}`}>
        {days.map((d) => (
          <div key={d.day} className="col" title={`${fmt(d.day)}: ${d[field]}`}>
            <span className="col-bar" style={{ height: `${(d[field] / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="cols-axis"><span>{fmt(days[0].day)}</span><span>Today</span></div>
    </figure>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.rpc("team_dashboard_stats").then(({ data, error }) => {
      if (error) setError(error.message);
      else setStats(data);
    });
  }, []);

  if (error) return <p className="error">Could not load the dashboard: {error}</p>;
  if (!stats) return <p className="muted">Loading…</p>;

  return (
    <div className="dashboard">
      <div className="stats">
        <Stat label="Live jobs" value={stats.published_jobs} />
        <Stat label="Applications" value={stats.applications_total} note={`${stats.applications_week} this week`} />
        <Stat label="Job seekers signed up" value={stats.signups_total} note={`${stats.signups_week} this week`} />
        <Stat label="AI tool uses" value={stats.ai_uses_week} note="this week" />
      </div>
      <div className="charts">
        <Columns title="Applications per day" days={stats.daily} field="applications" />
        <Columns title="New job seekers per day" days={stats.daily} field="signups" />
        <BarList
          title="Live jobs by category"
          rows={stats.jobs_by_category.map((r) => ({ label: catLabel[r.label] || r.label, n: r.n }))}
          empty="No live jobs yet."
        />
        <BarList title="Most applied-for jobs" rows={stats.top_jobs} empty="No applications yet." />
      </div>
    </div>
  );
}
