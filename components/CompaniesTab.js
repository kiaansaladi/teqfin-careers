"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { industryLabels } from "../lib/employers";

const empty = { name: "", about: "", industry: "both", locations: "", website: "", status: "published" };
const isMissingTable = (error) => ["42P01", "PGRST205"].includes(error?.code);
const SQL_HINT = "Company management isn't switched on in the database yet. Ask an admin to run supabase/13_companies_and_certifications.sql.";

function cleanWebsite(v) {
  const t = v.trim();
  if (!t) return null;
  const full = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try {
    return new URL(full).href;
  } catch {
    return undefined;
  }
}

function CompanyForm({ initial, onSaved, onCancel }) {
  const [c, setC] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setC({ ...c, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    const website = cleanWebsite(c.website);
    if (website === undefined) {
      setError("The website doesn't look like a web address. Example: www.company.com");
      return;
    }
    setBusy(true);
    const row = {
      name: c.name.trim(),
      about: c.about.trim() || null,
      industry: c.industry,
      locations: c.locations.trim() || null,
      website,
      status: c.status,
    };
    const { error } = c.id
      ? await supabase.from("employers").update(row).eq("id", c.id)
      : await supabase.from("employers").insert(row);
    setBusy(false);
    if (isMissingTable(error)) setError(SQL_HINT);
    else if (error?.code === "23505") setError(`"${row.name}" is already in the list. Search for it and edit that one instead.`);
    else if (error) setError(error.message);
    else onSaved(c.id ? `"${row.name}" updated.` : `"${row.name}" added.`);
  }

  return (
    <form className="form job-form" onSubmit={submit}>
      <h2>{c.id ? "Edit company" : "Add a company"}</h2>
      <p className="muted">This is what visitors see on the public Companies page.</p>
      <div className="form-row">
        <label>Company name<input required maxLength={200} value={c.name} onChange={set("name")} /></label>
        <label>
          Industry
          <select value={c.industry} onChange={set("industry")}>
            {Object.entries(industryLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>
      <div className="form-row">
        <label><span>Locations <span className="muted">(optional, e.g. Dubai, Abu Dhabi)</span></span>
          <input maxLength={300} value={c.locations} onChange={set("locations")} />
        </label>
        <label><span>Website <span className="muted">(optional)</span></span>
          <input maxLength={500} placeholder="www.company.com" value={c.website} onChange={set("website")} />
        </label>
      </div>
      <label><span>About <span className="muted">(one or two sentences)</span></span>
        <textarea rows={3} maxLength={2000} value={c.about} onChange={set("about")} />
      </label>
      <label className="check">
        <input type="checkbox" checked={c.status === "published"} onChange={(e) => setC({ ...c, status: e.target.checked ? "published" : "hidden" })} />
        Show on the website
      </label>
      {c.id && c.name.trim() !== initial.name && initial.name && (
        <p className="notice">
          Tip: jobs are linked to a company by its name. If you rename it here, also update the company name on its jobs.
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save company"}</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function CompaniesTab({ isAdmin }) {
  const [rows, setRows] = useState(null);
  const [jobCounts, setJobCounts] = useState({});
  const [editing, setEditing] = useState(null);
  const [q, setQ] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [r, j] = await Promise.all([
      supabase.from("employers").select("id, name, about, industry, locations, website, status, updated_at").order("name"),
      supabase.from("jobs").select("company").eq("status", "published"),
    ]);
    if (isMissingTable(r.error)) setError(SQL_HINT);
    else if (r.error) setError(r.error.message);
    setRows(r.data || []);
    const counts = {};
    (j.data || []).forEach((x) => {
      const k = (x.company || "").trim().toLowerCase();
      counts[k] = (counts[k] || 0) + 1;
    });
    setJobCounts(counts);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggle(c) {
    setError("");
    const status = c.status === "published" ? "hidden" : "published";
    const { error } = await supabase.from("employers").update({ status }).eq("id", c.id);
    if (error) setError(error.message);
    else {
      setMessage(status === "published" ? `"${c.name}" is now on the website.` : `"${c.name}" is now hidden from the website.`);
      load();
    }
  }

  async function remove(c) {
    if (!window.confirm(`Delete "${c.name}" for good? Its jobs are not deleted. To keep it but take it off the website, use Hide instead.`)) return;
    const { error } = await supabase.from("employers").delete().eq("id", c.id);
    if (error) setError(error.message);
    else {
      setMessage(`"${c.name}" deleted.`);
      load();
    }
  }

  if (editing) {
    return (
      <CompanyForm
        initial={editing}
        onCancel={() => setEditing(null)}
        onSaved={(msg) => {
          setEditing(null);
          setMessage(msg);
          load();
        }}
      />
    );
  }

  const shown = (rows || []).filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <>
      <div className="panel-head">
        <h2>Companies <span className="muted">(public Companies page)</span></h2>
        <button className="btn primary small" onClick={() => { setMessage(""); setEditing(empty); }}>+ Add company</button>
      </div>
      <p className="muted">
        Companies shown to visitors on the Companies page. A company appears there only when it is in this list and set to “Shown”.
        New company names typed on a job are added here automatically.
      </p>
      <div className="task-filters">
        <label><span className="sr">Search</span>
          <input type="search" placeholder="Search companies…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      {message && <p className="success" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!rows ? (
        <p className="muted">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="muted">{rows.length ? "No companies match." : "No companies yet. Click “Add company”."}</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Company</th><th>On website</th><th>Open jobs</th><th className="hide-sm">Industry</th><th><span className="sr">Actions</span></th></tr>
            </thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.name}</strong>
                    {c.locations && <><br /><span className="muted">{c.locations}</span></>}
                    {!c.about && <><br /><span className="muted small-text">No description yet</span></>}
                  </td>
                  <td><span className={c.status === "published" ? "badge ok" : "badge"}>{c.status === "published" ? "Shown" : "Hidden"}</span></td>
                  <td>{jobCounts[c.name.trim().toLowerCase()] || 0}</td>
                  <td className="hide-sm">{industryLabels[c.industry]}</td>
                  <td className="row-actions">
                    <button className="link" onClick={() => {
                      setMessage("");
                      setEditing({ ...empty, ...c, about: c.about || "", locations: c.locations || "", website: c.website || "" });
                    }}>Edit</button>
                    <button className="link" onClick={() => toggle(c)}>{c.status === "published" ? "Hide" : "Show"}</button>
                    {isAdmin && <button className="link danger" onClick={() => remove(c)}>Delete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
