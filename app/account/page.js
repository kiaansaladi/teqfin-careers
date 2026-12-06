"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { useMyJobs } from "../../lib/useMyJobs";
import { statusLabels, categories } from "../../lib/data";
import { describeAlert } from "../../lib/filters";

const catLabels = Object.fromEntries(categories.map((c) => [c.id, c.label]));

function filtersToLink(f) {
  const p = new URLSearchParams();
  ["cert", "level", "mode", "smin", "smax"].forEach((k) => f[k] && p.set(k, f[k]));
  if (f.visa) p.set("visa", "1");
  const qs = p.toString();
  return `/${qs ? `?${qs}` : ""}#jobs`;
}

function JobAlerts() {
  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from("job_alerts")
      .select("id, filters, frequency, created_at")
      .order("created_at", { ascending: false });
    if (error) {
      // Table not there yet (07_job_alerts.sql not run): hide the section.
      if (error.code === "42P01" || error.code === "PGRST205") return setAlerts(false);
      return setError(error.message);
    }
    setAlerts(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function setFrequency(a, frequency) {
    const { error } = await supabase.from("job_alerts").update({ frequency }).eq("id", a.id);
    if (error) setError(error.message);
    else load();
  }

  async function remove(a) {
    const { error } = await supabase.from("job_alerts").delete().eq("id", a.id);
    if (error) setError(error.message);
    else load();
  }

  if (alerts === false) return null;
  return (
    <section className="panel" id="alerts">
      <h2>Job alerts</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {!alerts ? (
        <p className="muted">Loading…</p>
      ) : alerts.length === 0 ? (
        <p className="muted">No alerts yet. On the <Link href="/#jobs">jobs list</Link>, pick your filters and click “Email me new jobs like these”.</p>
      ) : (
        <ul className="saved-list">
          {alerts.map((a) => (
            <li key={a.id}>
              <div><strong><Link href={filtersToLink(a.filters)}>{describeAlert(a.filters, catLabels)}</Link></strong></div>
              <div className="row-actions">
                <select aria-label="How often" value={a.frequency} onChange={(e) => setFrequency(a, e.target.value)}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
                <button className="link danger" onClick={() => remove(a)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}


function MyApplications() {
  const [apps, setApps] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from("applications")
      .select("id, status, created_at, cv_path, jobs(id, title, company, location)")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setApps(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function withdraw(a) {
    if (!window.confirm(`Withdraw your application for "${a.jobs?.title}"?`)) return;
    const { error } = await supabase.from("applications").delete().eq("id", a.id);
    if (error) return setError(error.message);
    if (a.cv_path) await supabase.storage.from("cvs").remove([a.cv_path]);
    load();
  }

  return (
    <section className="panel">
      <h2>My applications</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {!apps ? (
        <p className="muted">Loading…</p>
      ) : apps.length === 0 ? (
        <p className="muted">You haven’t applied for any jobs yet. <Link href="/#jobs">Browse jobs</Link></p>
      ) : (
        <div className="table-wrap">
          <table className="table stack">
            <thead><tr><th>Job</th><th>Status</th><th className="hide-sm">Applied</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id}>
                  <td><strong>{a.jobs?.title || "Job no longer listed"}</strong><br /><span className="muted">{a.jobs ? `${a.jobs.company} · ${a.jobs.location}` : ""}</span></td>
                  <td><span className={`badge st-${a.status}`}>{statusLabels[a.status]}</span></td>
                  <td className="muted hide-sm" data-label="Applied">{new Date(a.created_at).toLocaleDateString()}</td>
                  <td><button className="link danger" onClick={() => withdraw(a)}>Withdraw</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function SavedJobs() {
  const { saved, applied, toggleSaved } = useMyJobs();
  const [jobs, setJobs] = useState(null);

  useEffect(() => {
    if (!saved.length) {
      setJobs([]);
      return;
    }
    supabase
      .from("jobs")
      .select("id, title, company, location")
      .in("id", saved)
      .eq("status", "published")
      .then(({ data }) => setJobs(data || []));
  }, [saved]);

  return (
    <section className="panel">
      <h2>Saved jobs</h2>
      {!jobs ? (
        <p className="muted">Loading…</p>
      ) : jobs.length === 0 ? (
        <p className="muted empty-note">No saved jobs. Click “Save” on any job to keep it here.</p>
      ) : (
        <ul className="saved-list">
          {jobs.map((j) => (
            <li key={j.id}>
              <div><strong>{j.title}</strong><br /><span className="muted">{j.company} · {j.location}</span></div>
              <div className="row-actions">
                {applied.includes(j.id) ? (
                  <span className="applied">Applied ✓</span>
                ) : (
                  <Link className="link" href={`/apply?job=${j.id}`}>Apply</Link>
                )}
                <button className="link danger" onClick={() => toggleSaved(j.id)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setName(profile?.full_name || "");
  }, [profile]);

  async function save(e) {
    e.preventDefault();
    const { error } = await supabase.from("profiles").update({ full_name: name.trim() }).eq("id", user.id);
    setMsg(error ? error.message : "Saved.");
    if (!error) refreshProfile();
  }

  return (
    <section className="panel">
      <h2>Your details</h2>
      <form className="form" onSubmit={save}>
        <label>Full name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Email<input value={user.email} readOnly disabled /></label>
        {msg && <p className="muted" role="status">{msg}</p>}
        <div className="form-actions">
          <button className="btn primary small">Save</button>
          <Link className="link" href="/forgot-password">Change password</Link>
        </div>
      </form>
    </section>
  );
}

export default function Account() {
  const { ready, configured, user } = useAuth();

  let body;
  if (!configured) body = <p className="notice">Accounts are not switched on yet.</p>;
  else if (!ready) body = <p className="muted">Loading…</p>;
  else if (!user) body = <p className="notice">Please <Link href="/signin?next=%2Faccount">sign in</Link> to see your account.</p>;
  else
    body = (
      <div className="account-grid">
        <MyApplications />
        <SavedJobs />
        <JobAlerts />
        <Profile />
      </div>
    );

  return (
    <>
      <Navbar />
      <main className="page wide">
        <h1 className="page-title">My account</h1>
        {body}
      </main>
      <Footer />
    </>
  );
}
