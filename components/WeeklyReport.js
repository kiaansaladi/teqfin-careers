"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";

const DAY = 24 * 60 * 60 * 1000;
const REPLY_OUTCOMES = ["replied", "interested", "meeting"];

function isoDay(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Monday 00:00 (local time) of the week that contains `d`.
function mondayOf(d) {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}

function weekLabel(start) {
  const end = new Date(start.getTime() + 6 * DAY);
  const opts = { day: "numeric", month: "short" };
  return `${start.toLocaleDateString(undefined, opts)} – ${end.toLocaleDateString(undefined, { ...opts, year: "numeric" })}`;
}

function personName(p) {
  return p ? p.full_name || p.email : "Unassigned";
}

// Weekly numbers for the managers' review: tasks finished per person,
// companies contacted and replies received, applications received.
export default function WeeklyReport() {
  const [start, setStart] = useState(() => mondayOf(new Date()));
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const end = useMemo(() => new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7), [start]);
  const isThisWeek = mondayOf(new Date()).getTime() === start.getTime();

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError("");
    const from = start.toISOString();
    const to = end.toISOString();
    const fromDay = isoDay(start);
    const lastDay = isoDay(new Date(end.getTime() - DAY));

    Promise.all([
      supabase.rpc("team_members"),
      supabase.from("team_tasks").select("id, title, assigned_to, status, due_date, completed_at"),
      supabase.from("outreach_activity").select("company_id, kind, outcome, created_by, happened_on").gte("happened_on", fromDay).lte("happened_on", lastDay),
      supabase.from("outreach_companies").select("id", { count: "exact", head: true }).gte("created_at", from).lt("created_at", to),
      supabase.from("applications").select("id", { count: "exact", head: true }).gte("created_at", from).lt("created_at", to),
    ]).then(([team, tasks, acts, newCompanies, apps]) => {
      if (cancelled) return;
      const err = team.error || tasks.error || acts.error;
      if (err) {
        setError(
          ["42P01", "PGRST205"].includes(err.code)
            ? "The report needs the outreach activity log. Ask an admin to run supabase/11_outreach_activity.sql."
            : err.message
        );
        return;
      }
      setData({
        team: team.data || [],
        tasks: tasks.data || [],
        acts: acts.data || [],
        newCompanies: newCompanies.error ? null : newCompanies.count,
        apps: apps.error ? null : apps.count,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [start, end]);

  const report = useMemo(() => {
    if (!data) return null;
    const from = start.getTime();
    const to = end.getTime();
    const today = isoDay(new Date());
    const people = {};
    const row = (id) =>
      (people[id || "none"] ||= { id, done: [], open: 0, overdue: 0, contacts: 0, companies: new Set(), replies: 0 });
    data.team.forEach((p) => row(p.id));

    for (const t of data.tasks) {
      const done = t.completed_at && new Date(t.completed_at).getTime() >= from && new Date(t.completed_at).getTime() < to;
      if (done) row(t.assigned_to).done.push(t.title);
      if (t.status !== "done") {
        row(t.assigned_to).open += 1;
        if (t.due_date && t.due_date < today) row(t.assigned_to).overdue += 1;
      }
    }
    const contactedCompanies = new Set();
    const repliedCompanies = new Set();
    for (const a of data.acts) {
      if (a.kind === "note") continue;
      const r = row(a.created_by);
      r.contacts += 1;
      r.companies.add(a.company_id);
      contactedCompanies.add(a.company_id);
      if (REPLY_OUTCOMES.includes(a.outcome)) {
        r.replies += 1;
        repliedCompanies.add(a.company_id);
      }
    }
    const byId = Object.fromEntries(data.team.map((p) => [p.id, p]));
    const rows = Object.values(people)
      .filter((r) => r.id || r.done.length || r.open)
      .map((r) => ({ ...r, name: r.id ? personName(byId[r.id]) : "Unassigned", companies: r.companies.size }))
      .sort((a, b) => b.done.length - a.done.length || b.contacts - a.contacts || a.name.localeCompare(b.name));
    return {
      rows,
      tasksDone: rows.reduce((n, r) => n + r.done.length, 0),
      contacted: contactedCompanies.size,
      contacts: rows.reduce((n, r) => n + r.contacts, 0),
      replied: repliedCompanies.size,
    };
  }, [data, start, end]);

  const shift = (weeks) => setStart(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7 * weeks));

  return (
    <div className="weekly-report">
      <div className="panel-head">
        <h2>Weekly report</h2>
        <div className="form-actions no-print">
          <button className="btn ghost small" onClick={() => window.print()} disabled={!report}>Print / save as PDF</button>
        </div>
      </div>
      <div className="week-picker">
        <button className="btn ghost small no-print" onClick={() => shift(-1)} aria-label="Previous week">←</button>
        <strong>{weekLabel(start)}</strong>
        {isThisWeek && <span className="badge">This week so far</span>}
        <button className="btn ghost small no-print" onClick={() => shift(1)} disabled={isThisWeek} aria-label="Next week">→</button>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!report && !error && <p className="muted">Loading report…</p>}

      {report && (
        <>
          <div className="stats report-stats">
            <div className="stat"><span className="stat-label">Tasks finished</span><strong>{report.tasksDone}</strong></div>
            <div className="stat">
              <span className="stat-label">Companies contacted</span><strong>{report.contacted}</strong>
              <span className="stat-note">{report.contacts} calls, emails and meetings</span>
            </div>
            <div className="stat"><span className="stat-label">Companies that replied</span><strong>{report.replied}</strong>
              <span className="stat-note">{report.contacted ? Math.round((report.replied / report.contacted) * 100) : 0}% reply rate</span>
            </div>
            <div className="stat">
              <span className="stat-label">Job applications</span><strong>{data.apps ?? "–"}</strong>
              <span className="stat-note">{data.newCompanies ?? "–"} new companies added to outreach</span>
            </div>
          </div>

          <h3 className="form-section">By person</h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Team member</th><th>Tasks finished</th><th>Open now</th><th>Overdue now</th>
                  <th>Contacts made</th><th>Companies</th><th>Replies</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r) => (
                  <tr key={r.id || "none"}>
                    <td>
                      <strong>{r.name}</strong>
                      {r.done.length > 0 && (
                        <ul className="report-done">{r.done.map((t, i) => <li key={i}>✓ {t}</li>)}</ul>
                      )}
                    </td>
                    <td>{r.done.length}</td>
                    <td>{r.open}</td>
                    <td>{r.overdue > 0 ? <span className="badge st-rejected">{r.overdue}</span> : 0}</td>
                    <td>{r.contacts}</td>
                    <td>{r.companies}</td>
                    <td>{r.replies}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small-text">
            “Open now” and “Overdue now” are as of today. Contacts count logged calls, emails, LinkedIn messages and meetings
            (not notes); replies count results of “They replied”, “Interested” or “Meeting booked”.
          </p>
        </>
      )}
    </div>
  );
}
