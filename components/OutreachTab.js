"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import OutreachHistory from "./OutreachHistory";

const countries = ["India", "UAE", "Saudi Arabia", "Qatar", "Bahrain", "Kuwait", "Oman", "Other"];
const sectors = { fintech: "FinTech", cyber: "Cybersecurity", both: "FinTech + Cyber" };
const companyTypes = { employer: "Company (hires directly)", staffing: "Staffing / recruitment firm" };
const channels = { email: "Email", phone: "Phone", in_person: "In person", linkedin: "LinkedIn" };
export const outreachStatuses = {
  to_contact: "To contact",
  contacted: "Contacted",
  follow_up: "Follow up",
  interested: "Interested",
  partner: "Partner ✓",
  not_interested: "Not interested",
};
const statusClass = {
  contacted: "st-reviewing",
  follow_up: "st-reviewing",
  interested: "st-shortlisted",
  partner: "st-hired",
  not_interested: "st-rejected",
};

const emptyCompany = {
  name: "", country: "UAE", city: "", sector: "both", company_type: "employer", website: "",
  contact_name: "", contact_role: "", contact_email: "", contact_phone: "", channel: "",
  status: "to_contact", last_contacted: "", next_follow_up: "", owner: "", notes: "",
};

const isMissingTable = (error) => ["42P01", "PGRST205", "PGRST202", "42883"].includes(error?.code);
const SQL_HINT = "The outreach tracker isn't switched on in the database yet. Ask an admin to run supabase/09_outreach.sql.";

function personName(p) {
  return p ? p.full_name || p.email : "";
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDate(v) {
  if (!v) return "";
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

// Add https:// when someone types "example.com", and only ever link to web addresses.
function webLink(url) {
  if (!url) return null;
  const v = url.trim();
  const full = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(full);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

function csvCell(v) {
  let s = v == null ? "" : String(v);
  // Stop spreadsheet apps from running text that starts like a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

function CompanyForm({ initial, team, onSaved, onCancel }) {
  const [c, setC] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setC({ ...c, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (c.website.trim() && !webLink(c.website)) {
      setError("The website doesn't look like a web address. Example: www.company.com");
      return;
    }
    setBusy(true);
    const clean = (v) => (typeof v === "string" ? v.trim() || null : v);
    const row = {
      name: c.name.trim(),
      country: c.country,
      city: clean(c.city),
      sector: c.sector,
      company_type: c.company_type,
      website: clean(c.website),
      contact_name: clean(c.contact_name),
      contact_role: clean(c.contact_role),
      contact_email: clean(c.contact_email),
      contact_phone: clean(c.contact_phone),
      channel: c.channel || null,
      status: c.status,
      last_contacted: c.last_contacted || null,
      next_follow_up: c.next_follow_up || null,
      owner: c.owner || null,
      notes: clean(c.notes),
    };
    const query = c.id
      ? supabase.from("outreach_companies").update(row).eq("id", c.id)
      : supabase.from("outreach_companies").insert(row);
    const { error } = await query;
    setBusy(false);
    if (isMissingTable(error)) setError(SQL_HINT);
    else if (error?.code === "23505") setError(`"${row.name}" is already on the list for ${row.country}. Search for it and update that entry instead.`);
    else if (error) setError(error.message);
    else onSaved(c.id ? `"${row.name}" updated.` : `"${row.name}" added.`);
  }

  return (
    <form className="form job-form" onSubmit={submit}>
      <h2>{c.id ? "Edit company" : "Add a company"}</h2>
      <div className="form-row">
        <label>Company name<input required maxLength={200} placeholder="e.g. Emirates NBD" value={c.name} onChange={set("name")} /></label>
        <label>
          Type
          <select value={c.company_type} onChange={set("company_type")}>
            {Object.entries(companyTypes).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>
      <div className="form-row">
        <label>
          Country
          <select value={c.country} onChange={set("country")}>
            {countries.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <label>City<input maxLength={100} placeholder="e.g. Dubai, Bengaluru" value={c.city} onChange={set("city")} /></label>
      </div>
      <div className="form-row">
        <label>
          Hires for
          <select value={c.sector} onChange={set("sector")}>
            {Object.entries(sectors).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label>Website or careers page<input maxLength={500} placeholder="e.g. www.company.com/careers" value={c.website} onChange={set("website")} /></label>
      </div>

      <h3 className="form-section">Contact person</h3>
      <div className="form-row">
        <label>Name<input maxLength={200} value={c.contact_name} onChange={set("contact_name")} /></label>
        <label>Job title<input maxLength={200} placeholder="e.g. HR Manager" value={c.contact_role} onChange={set("contact_role")} /></label>
      </div>
      <div className="form-row">
        <label>Email<input type="email" maxLength={320} value={c.contact_email} onChange={set("contact_email")} /></label>
        <label>Phone<input type="tel" maxLength={50} placeholder="+971 …" value={c.contact_phone} onChange={set("contact_phone")} /></label>
      </div>

      <h3 className="form-section">Outreach</h3>
      <div className="form-row">
        <label>
          Status
          <select value={c.status} onChange={set("status")}>
            {Object.entries(outreachStatuses).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label>
          Who is handling it
          <select value={c.owner} onChange={set("owner")}>
            <option value="">Nobody yet</option>
            {team.map((p) => <option key={p.id} value={p.id}>{personName(p)}</option>)}
          </select>
        </label>
      </div>
      <div className="form-row">
        <label>
          Contacted by
          <select value={c.channel} onChange={set("channel")}>
            <option value="">Not yet</option>
            {Object.entries(channels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label>Last contacted<input type="date" value={c.last_contacted} onChange={set("last_contacted")} /></label>
      </div>
      <div className="form-row">
        <label>Next follow-up<input type="date" value={c.next_follow_up} onChange={set("next_follow_up")} /></label>
        <span />
      </div>
      <label><span>Notes <span className="muted">(what was said, open roles, next step)</span></span>
        <textarea rows={4} maxLength={4000} value={c.notes} onChange={set("notes")} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save company"}</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function OutreachTab({ me, isAdmin }) {
  const [rows, setRows] = useState(null);
  const [team, setTeam] = useState([]);
  const [editing, setEditing] = useState(null);
  const [historyFor, setHistoryFor] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [country, setCountry] = useState("");
  const [sector, setSector] = useState("");
  const [status, setStatus] = useState("");
  const [owner, setOwner] = useState("");

  const load = useCallback(async () => {
    const [r, m] = await Promise.all([
      supabase.from("outreach_companies").select("*").order("updated_at", { ascending: false }),
      supabase.rpc("team_members"),
    ]);
    const err = r.error || m.error;
    if (isMissingTable(err)) setError(SQL_HINT);
    else if (err) setError(err.message);
    else setError("");
    setRows(r.data || []);
    setTeam(m.data || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byId = useMemo(() => Object.fromEntries(team.map((p) => [p.id, p])), [team]);
  const now = today();

  const shown = (rows || []).filter((c) => {
    if (country && c.country !== country) return false;
    if (sector && c.sector !== sector && !(c.sector === "both" && sector !== "both")) return false;
    if (status && c.status !== status) return false;
    if (owner === "me" ? c.owner !== me : owner === "none" ? c.owner : owner && c.owner !== owner) return false;
    if (q) {
      const hay = [c.name, c.city, c.contact_name, c.contact_email, c.notes].join(" ").toLowerCase();
      if (!hay.includes(q.trim().toLowerCase())) return false;
    }
    return true;
  });

  const counts = (rows || []).reduce((acc, c) => ({ ...acc, [c.status]: (acc[c.status] || 0) + 1 }), {});
  const dueFollowUps = (rows || []).filter(
    (c) => c.next_follow_up && c.next_follow_up <= now && !["partner", "not_interested"].includes(c.status)
  ).length;

  async function quickStatus(c, value) {
    setError("");
    setMessage("");
    const patch = { status: value };
    if (["contacted", "follow_up", "interested", "partner"].includes(value) && c.status === "to_contact" && !c.last_contacted) {
      patch.last_contacted = now;
    }
    const { error } = await supabase.from("outreach_companies").update(patch).eq("id", c.id);
    if (error) setError(error.message);
    else load();
  }

  async function remove(c) {
    if (!window.confirm(`Remove "${c.name}" from the list? This cannot be undone.`)) return;
    setError("");
    const { error } = await supabase.from("outreach_companies").delete().eq("id", c.id);
    if (error) setError(error.message);
    else {
      setMessage(`"${c.name}" removed.`);
      load();
    }
  }

  function exportCsv() {
    const head = ["Company", "Type", "Country", "City", "Hires for", "Website", "Contact", "Job title", "Email", "Phone",
      "Contacted by", "Status", "Last contacted", "Next follow-up", "Handled by", "Notes"];
    const lines = shown.map((c) => [
      c.name, companyTypes[c.company_type], c.country, c.city, sectors[c.sector], c.website, c.contact_name, c.contact_role,
      c.contact_email, c.contact_phone, channels[c.channel] || "", outreachStatuses[c.status], c.last_contacted,
      c.next_follow_up, personName(byId[c.owner]), c.notes,
    ].map(csvCell).join(","));
    const blob = new Blob(["﻿" + [head.map(csvCell).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `teqfin-outreach-${now}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  if (historyFor) {
    return (
      <OutreachHistory
        company={historyFor}
        me={me}
        isAdmin={isAdmin}
        byId={byId}
        onClose={() => {
          setHistoryFor(null);
          load();
        }}
      />
    );
  }

  if (editing) {
    return (
      <CompanyForm
        initial={editing}
        team={team}
        onCancel={() => setEditing(null)}
        onSaved={(msg) => {
          setEditing(null);
          setMessage(msg);
          load();
        }}
      />
    );
  }

  return (
    <>
      <div className="panel-head">
        <h2>Companies &amp; outreach {rows && <span className="muted">({rows.length})</span>}</h2>
        <div className="form-actions">
          {rows && rows.length > 0 && <button className="btn ghost small" onClick={exportCsv}>Download list (CSV)</button>}
          <button className="btn primary small" onClick={() => { setMessage(""); setEditing({ ...emptyCompany, owner: me }); }}>
            + Add company
          </button>
        </div>
      </div>

      {rows && rows.length > 0 && (
        <div className="outreach-summary">
          {Object.entries(outreachStatuses).map(([v, l]) => (
            <button
              key={v}
              className={"outreach-count" + (status === v ? " on" : "")}
              onClick={() => setStatus(status === v ? "" : v)}
              aria-pressed={status === v}
            >
              <strong>{counts[v] || 0}</strong>
              <span>{l}</span>
            </button>
          ))}
        </div>
      )}
      {dueFollowUps > 0 && (
        <p className="notice">📅 {dueFollowUps} follow-up{dueFollowUps === 1 ? " is" : "s are"} due today or overdue (marked in red below).</p>
      )}

      <div className="task-filters">
        <label><span className="sr">Search</span>
          <input type="search" placeholder="Search company, contact, notes…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label><span className="sr">Country</span>
          <select value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">All countries</option>
            {countries.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <label><span className="sr">Sector</span>
          <select value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="">FinTech &amp; Cyber</option>
            <option value="fintech">FinTech</option>
            <option value="cyber">Cybersecurity</option>
          </select>
        </label>
        <label><span className="sr">Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Any status</option>
            {Object.entries(outreachStatuses).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label><span className="sr">Handled by</span>
          <select value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">Anyone</option>
            <option value="me">Me</option>
            <option value="none">Nobody yet</option>
            {team.filter((p) => p.id !== me).map((p) => <option key={p.id} value={p.id}>{personName(p)}</option>)}
          </select>
        </label>
      </div>

      {message && <p className="success" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {!rows ? (
        <p className="muted">Loading companies…</p>
      ) : rows.length === 0 ? (
        <p className="muted empty-note">No companies yet. Click “Add company” to start the list of FinTech and cyber hiring companies.</p>
      ) : shown.length === 0 ? (
        <p className="muted empty-note">No companies match these filters.</p>
      ) : (
        <div className="table-wrap">
          <table className="table stack">
            <thead>
              <tr><th>Company</th><th>Contact</th><th>Status</th><th className="hide-sm">Follow-up</th><th className="hide-sm">Handled by</th><th><span className="sr">Actions</span></th></tr>
            </thead>
            <tbody>
              {shown.map((c) => {
                const link = webLink(c.website);
                const due = c.next_follow_up && c.next_follow_up <= now && !["partner", "not_interested"].includes(c.status);
                return (
                  <tr key={c.id}>
                    <td>
                      <strong>{link ? <a href={link} target="_blank" rel="noopener noreferrer">{c.name}</a> : c.name}</strong>
                      <br />
                      <span className="muted">
                        {[c.city, c.country].filter(Boolean).join(", ")} · {sectors[c.sector]}
                        {c.company_type === "staffing" && " · Staffing firm"}
                      </span>
                      {c.notes && <p className="outreach-notes">{c.notes}</p>}
                    </td>
                    <td>
                      {c.contact_name && <>{c.contact_name}{c.contact_role && <span className="muted"> ({c.contact_role})</span>}<br /></>}
                      {c.contact_email && <><a href={`mailto:${c.contact_email}`}>{c.contact_email}</a><br /></>}
                      {c.contact_phone && <a href={`tel:${c.contact_phone.replace(/[^\d+]/g, "")}`}>{c.contact_phone}</a>}
                      {!c.contact_name && !c.contact_email && !c.contact_phone && <span className="muted">Not added</span>}
                    </td>
                    <td>
                      <select aria-label={`Status of ${c.name}`} value={c.status} onChange={(e) => quickStatus(c, e.target.value)}>
                        {Object.entries(outreachStatuses).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                      <br />
                      {c.channel && <span className={"badge " + (statusClass[c.status] || "")}>{channels[c.channel]}</span>}
                      {c.last_contacted && <span className="muted small-text"> {formatDate(c.last_contacted)}</span>}
                    </td>
                    <td className="hide-sm" data-label="Follow-up">
                      {c.next_follow_up ? (
                        <span className={due ? "badge st-rejected" : "badge"}>{formatDate(c.next_follow_up)}</span>
                      ) : <span className="muted">-</span>}
                    </td>
                    <td className="hide-sm" data-label="Handled by">{personName(byId[c.owner]) || <span className="muted">Nobody</span>}</td>
                    <td className="row-actions">
                      <button className="link" onClick={() => { setMessage(""); setHistoryFor(c); }}>Log contact</button>
                      <button className="link" onClick={() => {
                        setMessage("");
                        const blank = Object.fromEntries(Object.keys(emptyCompany).map((k) => [k, c[k] ?? emptyCompany[k]]));
                        setEditing({ ...blank, id: c.id });
                      }}>Edit</button>
                      {(isAdmin || c.created_by === me) && <button className="link danger" onClick={() => remove(c)}>Delete</button>}
                    </td>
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
