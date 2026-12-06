"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { useMyJobs } from "../../lib/useMyJobs";
import { statusLabels } from "../../lib/data";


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
