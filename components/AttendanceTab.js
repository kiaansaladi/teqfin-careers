"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { myTz, dayIn, timeIn, isLate, leftEarly, hoursBetween, formatDay, addDaysIso, isMissingTable, WORKDAY_SQL_HINT } from "../lib/workday";

// Monday of the week that contains an ISO date.
function mondayIso(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return addDaysIso(iso, -dow);
}

const short = (ts, tz) => timeIn(ts, tz).replace(/\s[A-Z+0-9:]+$/, "");

// Admins: who checked in and out, and when, for one week.
export default function AttendanceTab() {
  const today = dayIn(myTz());
  const [monday, setMonday] = useState(mondayIso(today));
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const days = useMemo(() => [0, 1, 2, 3, 4, 5, 6].map((i) => addDaysIso(monday, i)), [monday]);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    Promise.all([
      supabase.rpc("team_members"),
      supabase.from("attendance").select("user_id, work_date, tz, check_in_at, check_out_at").gte("work_date", days[0]).lte("work_date", days[6]),
      supabase.from("daily_reports").select("user_id, report_date").gte("report_date", days[0]).lte("report_date", days[6]),
    ]).then(([m, a, r]) => {
      if (cancelled) return;
      if (isMissingTable(a.error) || isMissingTable(r.error)) return setError(WORKDAY_SQL_HINT);
      const err = m.error || a.error || r.error;
      if (err) return setError(err.message);
      setError("");
      const cell = {};
      (a.data || []).forEach((x) => (cell[`${x.user_id}|${x.work_date}`] = x));
      const reported = new Set((r.data || []).map((x) => `${x.user_id}|${x.report_date}`));
      setData({ team: m.data || [], cell, reported });
    });
    return () => {
      cancelled = true;
    };
  }, [days]);

  return (
    <>
      <div className="panel-head">
        <h2>Attendance</h2>
      </div>
      <div className="week-picker">
        <button className="btn ghost small" onClick={() => setMonday(addDaysIso(monday, -7))} aria-label="Previous week">←</button>
        <strong>{formatDay(days[0], { day: "numeric", month: "short" })} – {formatDay(days[6], { day: "numeric", month: "short", year: "numeric" })}</strong>
        <button className="btn ghost small" onClick={() => setMonday(addDaysIso(monday, 7))} disabled={days[6] >= today} aria-label="Next week">→</button>
      </div>
      <p className="muted small-text">
        Times are each person’s local time. Red = checked in after 9:00 AM or out before 6:00 PM. 📝 = daily report sent.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error ? (
        <p className="muted">Loading…</p>
      ) : data && (
        <div className="table-wrap">
          <table className="table attendance-table">
            <thead>
              <tr>
                <th>Team member</th>
                {days.map((d) => <th key={d} className={d === today ? "is-today" : ""}>{formatDay(d, { weekday: "short", day: "numeric" })}</th>)}
                <th>Days</th><th>Late</th><th>Early</th><th>Avg hours</th>
              </tr>
            </thead>
            <tbody>
              {data.team.map((p) => {
                let present = 0, late = 0, early = 0, hrs = 0, hrsDays = 0;
                const cells = days.map((d) => {
                  const a = data.cell[`${p.id}|${d}`];
                  const rep = data.reported.has(`${p.id}|${d}`);
                  if (!a) return <td key={d} className={d === today ? "is-today" : ""}>{rep ? "📝" : <span className="muted">–</span>}</td>;
                  present += 1;
                  const l = isLate(a.check_in_at, a.tz);
                  const e = a.check_out_at && leftEarly(a.check_out_at, a.tz);
                  if (l) late += 1;
                  if (e) early += 1;
                  const h = hoursBetween(a.check_in_at, a.check_out_at);
                  if (h != null) { hrs += h; hrsDays += 1; }
                  return (
                    <td key={d} className={d === today ? "is-today" : ""}>
                      <span className={l ? "late" : ""}>{short(a.check_in_at, a.tz)}</span>
                      {" → "}
                      {a.check_out_at ? <span className={e ? "late" : ""}>{short(a.check_out_at, a.tz)}</span> : <span className="muted">?</span>}
                      {rep && " 📝"}
                    </td>
                  );
                });
                return (
                  <tr key={p.id}>
                    <td><strong>{p.full_name || p.email}</strong></td>
                    {cells}
                    <td>{present}</td>
                    <td>{late ? <span className="badge st-rejected">{late}</span> : 0}</td>
                    <td>{early ? <span className="badge st-rejected">{early}</span> : 0}</td>
                    <td>{hrsDays ? Math.round((hrs / hrsDays) * 10) / 10 : "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
