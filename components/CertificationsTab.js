"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { CERT_COLUMNS, isMissingTable, sortCerts } from "../lib/certifications";

const empty = {
  name: "", area: "", issuer: "", level: "", why: "", url: "",
  show_on_page: true, use_in_filters: true, sort_order: 100,
};
const SQL_HINT = "Certification management isn't switched on in the database yet. Ask an admin to run supabase/13_companies_and_certifications.sql.";

function CertForm({ initial, areas, onSaved, onCancel }) {
  const [c, setC] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setC({ ...c, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    let url = c.url.trim();
    if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
    if (url) {
      try {
        new URL(url);
      } catch {
        setError("The official link doesn't look like a web address.");
        return;
      }
    }
    setBusy(true);
    const row = {
      name: c.name.trim(),
      area: c.area.trim(),
      issuer: c.issuer.trim() || null,
      level: c.level.trim() || null,
      why: c.why.trim() || null,
      url: url || null,
      show_on_page: !!c.show_on_page,
      use_in_filters: !!c.use_in_filters,
      sort_order: Number.isFinite(Number(c.sort_order)) ? Math.round(Number(c.sort_order)) : 100,
    };
    const { error } = c.id
      ? await supabase.from("certifications").update(row).eq("id", c.id)
      : await supabase.from("certifications").insert(row);
    setBusy(false);
    if (isMissingTable(error)) setError(SQL_HINT);
    else if (error?.code === "23505") setError(`"${row.name}" is already in the list.`);
    else if (error?.code === "42501") setError("Only admins can change certifications.");
    else if (error) setError(error.message);
    else onSaved(c.id ? `"${row.name}" updated.` : `"${row.name}" added.`);
  }

  return (
    <form className="form job-form" onSubmit={submit}>
      <h2>{c.id ? "Edit certification" : "Add a certification"}</h2>
      <div className="form-row">
        <label>Name<input required maxLength={200} placeholder="e.g. CISSP" value={c.name} onChange={set("name")} /></label>
        <label>
          <span>Group <span className="muted">(pick or type a new one)</span></span>
          <input required maxLength={100} list="cert-areas" value={c.area} onChange={set("area")} />
          <datalist id="cert-areas">{areas.map((a) => <option key={a} value={a} />)}</datalist>
        </label>
      </div>
      <div className="form-row">
        <label>Issued by<input maxLength={200} placeholder="e.g. ISC2" value={c.issuer} onChange={set("issuer")} /></label>
        <label>Level<input maxLength={200} placeholder="e.g. Intermediate" value={c.level} onChange={set("level")} /></label>
      </div>
      <label><span>Why it matters <span className="muted">(one sentence for job seekers)</span></span>
        <textarea rows={2} maxLength={1000} value={c.why} onChange={set("why")} />
      </label>
      <div className="form-row">
        <label>Official link<input maxLength={500} placeholder="https://…" value={c.url} onChange={set("url")} /></label>
        <label><span>Order <span className="muted">(smaller numbers show first)</span></span>
          <input type="number" value={c.sort_order} onChange={set("sort_order")} />
        </label>
      </div>
      <label className="check">
        <input type="checkbox" checked={c.show_on_page} onChange={(e) => setC({ ...c, show_on_page: e.target.checked })} />
        Show on the public Certifications page
      </label>
      <label className="check">
        <input type="checkbox" checked={c.use_in_filters} onChange={(e) => setC({ ...c, use_in_filters: e.target.checked })} />
        Use in the job filters and the job form
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save certification"}</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function CertificationsTab({ isAdmin }) {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("certifications").select(CERT_COLUMNS);
    if (isMissingTable(error)) setError(SQL_HINT);
    else if (error) setError(error.message);
    setRows(sortCerts(data || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const areas = [...new Set((rows || []).map((r) => r.area))];

  async function patch(c, change, msg) {
    setError("");
    const { error } = await supabase.from("certifications").update(change).eq("id", c.id);
    if (error) setError(error.message);
    else {
      setMessage(msg);
      load();
    }
  }

  async function remove(c) {
    if (!window.confirm(`Delete "${c.name}" for good? Jobs that list it keep it in their text.`)) return;
    const { error } = await supabase.from("certifications").delete().eq("id", c.id);
    if (error) setError(error.message);
    else {
      setMessage(`"${c.name}" deleted.`);
      load();
    }
  }

  if (editing) {
    return (
      <CertForm
        initial={editing}
        areas={areas}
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
        <h2>Certifications</h2>
        {isAdmin && (
          <button className="btn primary small" onClick={() => { setMessage(""); setEditing({ ...empty, area: areas[0] || "" }); }}>
            + Add certification
          </button>
        )}
      </div>
      <p className="muted">
        {isAdmin
          ? "This list feeds the public Certifications page and the certification filter on the jobs list."
          : "Only admins can change certifications. Ask Rathan, Bharani or Kiaan if something needs adding."}
      </p>
      {message && <p className="success" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!rows ? (
        <p className="muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="muted">No certifications yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Certification</th><th>Group</th><th>Certifications page</th><th>Job filters</th>{isAdmin && <th><span className="sr">Actions</span></th>}</tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong>{c.issuer && <><br /><span className="muted">{c.issuer}</span></>}</td>
                  <td>{c.area}</td>
                  <td>
                    {isAdmin ? (
                      <button className={c.show_on_page ? "badge ok as-button" : "badge as-button"} onClick={() => patch(c, { show_on_page: !c.show_on_page }, c.show_on_page ? `"${c.name}" hidden from the Certifications page.` : `"${c.name}" now shows on the Certifications page.`)}>
                        {c.show_on_page ? "Shown" : "Hidden"}
                      </button>
                    ) : <span className={c.show_on_page ? "badge ok" : "badge"}>{c.show_on_page ? "Shown" : "Hidden"}</span>}
                  </td>
                  <td>
                    {isAdmin ? (
                      <button className={c.use_in_filters ? "badge ok as-button" : "badge as-button"} onClick={() => patch(c, { use_in_filters: !c.use_in_filters }, c.use_in_filters ? `"${c.name}" removed from the job filters.` : `"${c.name}" added to the job filters.`)}>
                        {c.use_in_filters ? "Used" : "Not used"}
                      </button>
                    ) : <span className={c.use_in_filters ? "badge ok" : "badge"}>{c.use_in_filters ? "Used" : "Not used"}</span>}
                  </td>
                  {isAdmin && (
                    <td className="row-actions">
                      <button className="link" onClick={() => {
                        setMessage("");
                        setEditing({ ...empty, ...c, issuer: c.issuer || "", level: c.level || "", why: c.why || "", url: c.url || "" });
                      }}>Edit</button>
                      <button className="link danger" onClick={() => remove(c)}>Delete</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
