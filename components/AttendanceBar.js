"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { myTz, dayIn, timeIn, isLate, leftEarly, isMissingTable } from "../lib/workday";

// Check in / Check out strip at the top of the Team dashboard.
// `version` changes when another part of the page (the daily report) checks the person out.
export default function AttendanceBar({ me, version, onChange }) {
  const [row, setRow] = useState(undefined); // undefined = loading, null = not checked in today
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [off, setOff] = useState(false); // database step not run yet
  const tz = myTz();

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("attendance")
      .select("id, work_date, tz, check_in_at, check_out_at")
      .eq("user_id", me)
      .eq("work_date", dayIn(tz))
      .maybeSingle();
    if (isMissingTable(error)) setOff(true);
    else if (error) setError(error.message);
    setRow(data || null);
  }, [me, tz]);

  useEffect(() => {
    load();
  }, [load, version]);

  async function act(fn) {
    setBusy(true);
    setError("");
    const { error } = await supabase.rpc(fn, { tz });
    setBusy(false);
    if (error) setError(error.message);
    else {
      await load();
      onChange?.();
    }
  }

  if (off || row === undefined) return null;

  return (
    <section className="attendance-bar" aria-label="Check in and check out">
      <div className="attendance-status">
        {!row ? (
          <span>You haven’t checked in today.</span>
        ) : (
          <span>
            Checked in at <strong>{timeIn(row.check_in_at, row.tz)}</strong>
            {isLate(row.check_in_at, row.tz) && <span className="badge st-rejected">after 9:00</span>}
            {row.check_out_at && (
              <>
                {" · "}checked out at <strong>{timeIn(row.check_out_at, row.tz)}</strong>
                {leftEarly(row.check_out_at, row.tz) && <span className="badge st-rejected">before 6:00 PM</span>}
              </>
            )}
          </span>
        )}
      </div>
      <div className="attendance-actions">
        {!row ? (
          <button className="btn primary small" disabled={busy} onClick={() => act("check_in")}>{busy ? "…" : "Check in"}</button>
        ) : (
          <button className="btn ghost small" disabled={busy} onClick={() => act("check_out")}>
            {busy ? "…" : row.check_out_at ? "Check out again (update time)" : "Check out"}
          </button>
        )}
      </div>
      <p className="attendance-note muted">
        Your check-in and check-out times are recorded and visible to admins (Rathan, Bharani, Kiaan). Times use your own time zone.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
