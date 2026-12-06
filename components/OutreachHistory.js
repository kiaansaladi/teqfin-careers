"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export const activityKinds = { phone: "Phone call", email: "Email", in_person: "In person", linkedin: "LinkedIn", note: "Note" };
export const activityOutcomes = {
  no_reply: "No reply yet",
  replied: "They replied",
  interested: "Interested",
  meeting: "Meeting booked",
  not_interested: "Not interested",
};
const kindIcon = { phone: "📞", email: "✉️", in_person: "🤝", linkedin: "💼", note: "📝" };

const isMissingTable = (error) => ["42P01", "PGRST205"].includes(error?.code);
const SQL_HINT = "The activity log isn't switched on in the database yet. Ask an admin to run supabase/11_outreach_activity.sql.";

function isoDay(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDay(v) {
  if (!v) return "";
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function addDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return isoDay(d);
}

// One company's contact history, with a form to log a new call / email / meeting.
export default function OutreachHistory({ company, me, isAdmin, byId, onClose }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const blank = { kind: "phone", outcome: "", happened_on: isoDay(new Date()), note: "", next_follow_up: "" };
  const [form, setForm] = useState(blank);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("outreach_activity")
      .select("id, kind, outcome, happened_on, note, next_follow_up, created_by, created_at")
      .eq("company_id", company.id)
      .order("happened_on", { ascending: false })
      .order("created_at", { ascending: false });
    if (isMissingTable(error)) setError(SQL_HINT);
    else if (error) setError(error.message);
    setRows(data || []);
  }, [company.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (form.next_follow_up && form.next_follow_up < form.happened_on) {
      setError("The follow-up date is before the contact date. Please check the dates.");
      return;
    }
    if (form.kind === "note" && !form.note.trim()) {
      setError("Please write the note.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("outreach_activity").insert({
      company_id: company.id,
      kind: form.kind,
      outcome: form.kind === "note" ? null : form.outcome || null,
      happened_on: form.happened_on,
      note: form.note.trim() || null,
      next_follow_up: form.next_follow_up || null,
    });
    setBusy(false);
    if (isMissingTable(error)) setError(SQL_HINT);
    else if (error) setError(error.message);
    else {
      setForm(blank);
      setMessage("Saved to the history." + (form.next_follow_up ? ` Follow-up set for ${formatDay(form.next_follow_up)}.` : ""));
      load();
    }
  }

  async function remove(r) {
    if (!window.confirm("Delete this line from the history?")) return;
    const { error } = await supabase.from("outreach_activity").delete().eq("id", r.id);
    if (error) setError(error.message);
    else load();
  }

  return (
    <div className="outreach-history">
      <div className="panel-head">
        <h2>{company.name} <span className="muted">· {[company.city, company.country].filter(Boolean).join(", ")}</span></h2>
        <button className="btn ghost small" onClick={onClose}>← Back to the list</button>
      </div>
      {(company.contact_name || company.contact_email || company.contact_phone) && (
        <p className="muted">
          Contact: {[company.contact_name, company.contact_role].filter(Boolean).join(", ")}
          {company.contact_email && <> · <a href={`mailto:${company.contact_email}`}>{company.contact_email}</a></>}
          {company.contact_phone && <> · <a href={`tel:${company.contact_phone.replace(/[^\d+]/g, "")}`}>{company.contact_phone}</a></>}
        </p>
      )}

      <form className="form job-form history-form" onSubmit={submit}>
        <h3 className="form-section">Log a contact</h3>
        <div className="form-row">
          <label>
            What happened
            <select value={form.kind} onChange={set("kind")}>
              {Object.entries(activityKinds).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label>
            Date
            <input type="date" required max={isoDay(new Date())} value={form.happened_on} onChange={set("happened_on")} />
          </label>
        </div>
        {form.kind !== "note" && (
          <label>
            Result
            <select value={form.outcome} onChange={set("outcome")}>
              <option value="">Choose…</option>
              {Object.entries(activityOutcomes).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        )}
        <label><span>Notes <span className="muted">(who you spoke to, what they said)</span></span>
          <textarea rows={3} maxLength={2000} value={form.note} onChange={set("note")} />
        </label>
        <div className="follow-up-row">
          <label>
            Next follow-up
            <input type="date" min={form.happened_on} value={form.next_follow_up} onChange={set("next_follow_up")} />
          </label>
          <span className="quick-dates">
            {[["In 3 days", 3], ["In 1 week", 7], ["In 2 weeks", 14]].map(([l, n]) => (
              <button type="button" key={n} className="link" onClick={() => setForm({ ...form, next_follow_up: addDays(n) })}>{l}</button>
            ))}
          </span>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {message && <p className="success" role="status">{message}</p>}
        <div className="form-actions">
          <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save to history"}</button>
        </div>
      </form>

      <h3 className="form-section">History</h3>
      {!rows ? (
        <p className="muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="muted empty-note">Nothing logged yet. Use the form above after each call, email or meeting.</p>
      ) : (
        <ol className="history-list">
          {rows.map((r) => (
            <li key={r.id}>
              <span className="history-icon" aria-hidden="true">{kindIcon[r.kind]}</span>
              <div>
                <p className="history-line">
                  <strong>{activityKinds[r.kind]}</strong> on {formatDay(r.happened_on)}
                  {r.outcome && <> · {activityOutcomes[r.outcome]}</>}
                  {r.next_follow_up && <> · follow up {formatDay(r.next_follow_up)}</>}
                </p>
                {r.note && <p className="history-note">{r.note}</p>}
                <p className="muted small-text">
                  by {byId[r.created_by]?.full_name || byId[r.created_by]?.email || "a former team member"}
                  {(isAdmin || r.created_by === me) && <> · <button className="link danger" onClick={() => remove(r)}>Delete</button></>}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
