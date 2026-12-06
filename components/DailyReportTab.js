"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  myTz, dayIn, timeIn, isLate, leftEarly, hoursBetween, formatDay, addDaysIso, isMissingTable, WORKDAY_SQL_HINT,
} from "../lib/workday";

const blank = { done: "", hours: "", blockers: "", tomorrow: "" };

function ReportText({ r }) {
  return (
    <div className="report-text">
      <p><span className="muted">Done:</span> {r.done}</p>
      {r.blockers && <p><span className="muted">Blockers:</span> {r.blockers}</p>}
      {r.tomorrow && <p><span className="muted">Tomorrow:</span> {r.tomorrow}</p>}
    </div>
  );
}

function MyReports({ me, onCheckedOut }) {
  const tz = myTz();
  const today = dayIn(tz);
  const [form, setForm] = useState(blank);
  const [existing, setExisting] = useState(null);
  const [history, setHistory] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const load = useCallback(async () => {
    const [r, a] = await Promise.all([
      supabase.from("daily_reports").select("id, report_date, done, hours, blockers, tomorrow, updated_at")
        .eq("user_id", me).order("report_date", { ascending: false }).limit(15),
      supabase.from("attendance").select("check_in_at, check_out_at, tz").eq("user_id", me).eq("work_date", today).maybeSingle(),
    ]);
    if (isMissingTable(r.error)) {
      setError(WORKDAY_SQL_HINT);
      setHistory([]);
      return;
    }
    if (r.error) setError(r.error.message);
    const rows = r.data || [];
    const mine = rows.find((x) => x.report_date === today) || null;
    setExisting(mine);
    if (mine) setForm({ done: mine.done, hours: mine.hours ?? "", blockers: mine.blockers || "", tomorrow: mine.tomorrow || "" });
    setHistory(rows.filter((x) => x.report_date !== today));
    setAttendance(a.data || null);
  }, [me, today]);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    const hours = form.hours === "" ? null : Number(form.hours);
    if (hours !== null && (!Number.isFinite(hours) || hours < 0 || hours > 24)) {
      setError("Hours should be a number between 0 and 24.");
      return;
    }
    setBusy(true);
    const row = { done: form.done.trim(), hours, blockers: form.blockers.trim() || null, tomorrow: form.tomorrow.trim() || null };
    const { error } = existing
      ? await supabase.from("daily_reports").update(row).eq("id", existing.id)
      : await supabase.from("daily_reports").insert({ ...row, report_date: today });
    setBusy(false);
    if (isMissingTable(error)) setError(WORKDAY_SQL_HINT);
    else if (error) setError(error.message);
    else {
      setMessage(existing ? "Report updated." : "Report sent. Thank you!");
      load();
    }
  }

  async function checkOut() {
    setBusy(true);
    const { error } = await supabase.rpc("check_out", { tz });
    setBusy(false);
    if (error) setError(error.message);
    else {
      setMessage("Report sent and checked out. Have a good evening!");
      onCheckedOut?.();
      load();
    }
  }

  const worked = attendance && hoursBetween(attendance.check_in_at, attendance.check_out_at || new Date().toISOString());

  return (
    <>
      <form className="form job-form report-form" onSubmit={submit}>
        <h2>Today’s report <span className="muted">· {formatDay(today, { weekday: "long", day: "numeric", month: "long" })}</span></h2>
        <label><span>What did you do today?</span>
          <textarea required rows={4} maxLength={4000} placeholder="e.g. Called 5 staffing firms in Dubai, 2 interested; posted 3 jobs" value={form.done} onChange={set("done")} />
        </label>
        <div className="form-row">
          <label><span>Hours worked <span className="muted">{worked ? `(about ${worked} since check-in)` : "(optional)"}</span></span>
            <input type="number" min="0" max="24" step="0.5" inputMode="decimal" value={form.hours} onChange={set("hours")} />
          </label>
          <span />
        </div>
        <label><span>Anything blocking you? <span className="muted">(optional)</span></span>
          <textarea rows={2} maxLength={2000} value={form.blockers} onChange={set("blockers")} />
        </label>
        <label><span>Plan for tomorrow <span className="muted">(optional)</span></span>
          <textarea rows={2} maxLength={2000} value={form.tomorrow} onChange={set("tomorrow")} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {message && <p className="success" role="status">{message}</p>}
        <div className="form-actions">
          <button className="btn primary" disabled={busy}>{busy ? "Saving…" : existing ? "Update report" : "Send report"}</button>
          {existing && attendance && !attendance.check_out_at && (
            <button type="button" className="btn ghost" disabled={busy} onClick={checkOut}>Check out now</button>
          )}
        </div>
      </form>

      <h3 className="form-section">Your earlier reports</h3>
      {!history ? (
        <p className="muted">Loading…</p>
      ) : history.length === 0 ? (
        <p className="muted">No earlier reports yet.</p>
      ) : (
        <ul className="report-list">
          {history.map((r) => (
            <li key={r.id}>
              <p className="report-head"><strong>{formatDay(r.report_date)}</strong>{r.hours != null && <span className="muted"> · {r.hours} h</span>}</p>
              <ReportText r={r} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function TeamDay() {
  const [day, setDay] = useState(dayIn(myTz()));
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setData(null);
    Promise.all([
      supabase.rpc("team_members"),
      supabase.from("daily_reports").select("user_id, done, hours, blockers, tomorrow, updated_at").eq("report_date", day),
      supabase.from("attendance").select("user_id, tz, check_in_at, check_out_at").eq("work_date", day),
    ]).then(([m, r, a]) => {
      if (cancelled) return;
      const err = m.error || r.error || a.error;
      if (isMissingTable(r.error) || isMissingTable(a.error)) setError(WORKDAY_SQL_HINT);
      else if (err) setError(err.message);
      else setError("");
      setData({
        team: m.data || [],
        reports: Object.fromEntries((r.data || []).map((x) => [x.user_id, x])),
        attendance: Object.fromEntries((a.data || []).map((x) => [x.user_id, x])),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [day]);

  const today = dayIn(myTz());
  const missing = data ? data.team.filter((p) => !data.reports[p.id]).length : 0;

  return (
    <>
      <div className="week-picker">
        <button className="btn ghost small" onClick={() => setDay(addDaysIso(day, -1))} aria-label="Previous day">←</button>
        <strong>{formatDay(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</strong>
        <button className="btn ghost small" onClick={() => setDay(addDaysIso(day, 1))} disabled={day >= today} aria-label="Next day">→</button>
        {data && <span className={missing ? "badge st-rejected" : "badge ok"}>{missing ? `${missing} report${missing === 1 ? "" : "s"} missing` : "Everyone reported"}</span>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!data ? (
        <p className="muted">Loading…</p>
      ) : (
        <ul className="report-list">
          {data.team.map((p) => {
            const r = data.reports[p.id];
            const a = data.attendance[p.id];
            return (
              <li key={p.id} className={r ? "" : "is-missing"}>
                <p className="report-head">
                  <strong>{p.full_name || p.email}</strong>
                  {a ? (
                    <span className="muted">
                      {" · in "}{timeIn(a.check_in_at, a.tz)}
                      {isLate(a.check_in_at, a.tz) && <span className="badge st-rejected">late</span>}
                      {a.check_out_at ? <>{" · out "}{timeIn(a.check_out_at, a.tz)}</> : " · not checked out"}
                      {leftEarly(a.check_out_at, a.tz) && <span className="badge st-rejected">left early</span>}
                    </span>
                  ) : (
                    <span className="muted"> · no check-in</span>
                  )}
                  {r?.hours != null && <span className="muted"> · {r.hours} h</span>}
                </p>
                {r ? <ReportText r={r} /> : <p className="muted">No report{day === today ? " yet" : ""}.</p>}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function DailyReportTab({ me, isAdmin, onCheckedOut }) {
  const [view, setView] = useState("mine");
  return (
    <>
      <div className="panel-head">
        <h2>Daily report</h2>
        {isAdmin && (
          <div className="segmented" role="group" aria-label="Whose reports">
            <button className={view === "mine" ? "on" : ""} aria-pressed={view === "mine"} onClick={() => setView("mine")}>Mine</button>
            <button className={view === "team" ? "on" : ""} aria-pressed={view === "team"} onClick={() => setView("team")}>Whole team</button>
          </div>
        )}
      </div>
      {view === "team" && isAdmin ? <TeamDay /> : <MyReports me={me} onCheckedOut={onCheckedOut} />}
    </>
  );
}
