"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { categories } from "../../lib/data";

const jobCategories = categories.filter((c) => c.id !== "all");
const jobTypes = ["Full-time", "Part-time", "Contract", "Internship", "Remote"];
const emptyJob = {
  title: "",
  company: "",
  location: "",
  type: "Full-time",
  salary: "",
  category: jobCategories[0].id,
  skills: "",
  description: "",
  status: "published",
};

function JobForm({ initial, onSaved, onCancel }) {
  const [job, setJob] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setJob({ ...job, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const row = {
      title: job.title.trim(),
      company: job.company.trim(),
      location: job.location.trim(),
      type: job.type,
      salary: job.salary.trim() || null,
      category: job.category,
      skills: job.skills.split(",").map((s) => s.trim()).filter(Boolean),
      description: job.description.trim() || null,
      status: job.status,
    };
    const query = job.id
      ? supabase.from("jobs").update({ ...row, updated_at: new Date().toISOString() }).eq("id", job.id)
      : supabase.from("jobs").insert(row);
    const { error } = await query;
    setBusy(false);
    if (error) setError(error.message);
    else onSaved(job.id ? "Job updated." : "Job added.");
  }

  return (
    <form className="form job-form" onSubmit={submit}>
      <h2>{job.id ? "Edit job" : "Add a new job"}</h2>
      <div className="form-row">
        <label>Job title<input required value={job.title} onChange={set("title")} /></label>
        <label>Company<input required value={job.company} onChange={set("company")} /></label>
      </div>
      <div className="form-row">
        <label>Location<input required placeholder="e.g. Dubai" value={job.location} onChange={set("location")} /></label>
        <label>Salary<input placeholder="e.g. AED 15,000 – 22,000" value={job.salary} onChange={set("salary")} /></label>
      </div>
      <div className="form-row">
        <label>
          Job type
          <select value={job.type} onChange={set("type")}>
            {jobTypes.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>
          Category
          <select value={job.category} onChange={set("category")}>
            {jobCategories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
      </div>
      <label><span>Skills <span className="muted">(separate with commas)</span></span>
        <input placeholder="e.g. SIEM, Incident response, Security+" value={job.skills} onChange={set("skills")} />
      </label>
      <label>Description
        <textarea rows={6} value={job.description} onChange={set("description")} />
      </label>
      <label>
        Visibility
        <select value={job.status} onChange={set("status")}>
          <option value="published">Published (shown on the website)</option>
          <option value="draft">Draft (hidden, only staff can see it)</option>
        </select>
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save job"}</button>
        <button type="button" className="btn outline dark" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function JobsTab() {
  const [jobs, setJobs] = useState(null);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("jobs")
      .select("id, title, company, location, type, salary, category, skills, description, status, created_at")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setJobs(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleStatus(j) {
    setError("");
    const status = j.status === "published" ? "draft" : "published";
    const { error } = await supabase.from("jobs").update({ status, updated_at: new Date().toISOString() }).eq("id", j.id);
    if (error) setError(error.message);
    else {
      setMessage(status === "published" ? `"${j.title}" is now on the website.` : `"${j.title}" is now hidden.`);
      load();
    }
  }

  async function remove(j) {
    if (!window.confirm(`Delete "${j.title}" for good? This cannot be undone.`)) return;
    setError("");
    const { error } = await supabase.from("jobs").delete().eq("id", j.id);
    if (error) setError(error.message);
    else {
      setMessage(`"${j.title}" deleted.`);
      load();
    }
  }

  if (editing) {
    return (
      <JobForm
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

  return (
    <>
      <div className="panel-head">
        <h2>Jobs {jobs && <span className="muted">({jobs.length})</span>}</h2>
        <button className="btn primary small" onClick={() => { setMessage(""); setEditing(emptyJob); }}>+ Add job</button>
      </div>
      {message && <p className="success" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!jobs ? (
        <p className="muted">Loading jobs…</p>
      ) : jobs.length === 0 ? (
        <p className="muted">No jobs yet. Click “Add job” to post the first one.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Job</th><th>Location</th><th>Status</th><th className="hide-sm">Posted</th><th><span className="sr">Actions</span></th></tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td><strong>{j.title}</strong><br /><span className="muted">{j.company}</span></td>
                  <td>{j.location}</td>
                  <td><span className={j.status === "published" ? "badge ok" : "badge"}>{j.status === "published" ? "Published" : "Draft"}</span></td>
                  <td className="muted hide-sm">{new Date(j.created_at).toLocaleDateString()}</td>
                  <td className="row-actions">
                    <button className="link" onClick={() => {
                      setMessage("");
                      setEditing({
                        ...emptyJob,
                        ...j,
                        salary: j.salary || "",
                        description: j.description || "",
                        skills: (j.skills || []).join(", "),
                      });
                    }}>Edit</button>
                    <button className="link" onClick={() => toggleStatus(j)}>{j.status === "published" ? "Hide" : "Publish"}</button>
                    <button className="link danger" onClick={() => remove(j)}>Delete</button>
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

const roleLabels = { seeker: "Job seeker", staff: "Staff", admin: "Admin" };

function TeamTab({ me }) {
  const [people, setPeople] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, email, full_name, role, created_at")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setPeople(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function changeRole(p, role) {
    setError("");
    setMessage("");
    const { error } = await supabase.rpc("set_user_role", { target: p.id, new_role: role });
    if (error) setError(error.message);
    else {
      setMessage(`${p.full_name || p.email} is now ${roleLabels[role]}.`);
      load();
    }
  }

  const f = filter.trim().toLowerCase();
  const shown = (people || []).filter(
    (p) => !f || `${p.email} ${p.full_name}`.toLowerCase().includes(f)
  );

  return (
    <>
      <div className="panel-head col">
        <h2>Team and accounts</h2>
        <p className="muted">
          To add a team member: ask them to create an account on the website, then find them here and set them to
          “Staff”. Staff can add, edit and remove jobs. Admins can also manage the team.
        </p>
      </div>
      <label className="form search-people">
        <span className="sr">Search people</span>
        <input placeholder="Search by name or email" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </label>
      {message && <p className="success" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!people ? (
        <p className="muted">Loading…</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id}>
                  <td>{p.full_name || <span className="muted">(no name)</span>}</td>
                  <td>{p.email}</td>
                  <td>
                    {p.id === me ? (
                      <span>{roleLabels[p.role]} (you)</span>
                    ) : (
                      <select
                        aria-label={`Role for ${p.email}`}
                        value={p.role}
                        onChange={(e) => changeRole(p, e.target.value)}
                      >
                        {Object.entries(roleLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    )}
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

export default function Admin() {
  const { ready, configured, user, isStaff, isAdmin } = useAuth();
  const [tab, setTab] = useState("jobs");

  let body;
  if (!configured) {
    body = <p className="notice">The website is not connected to Supabase yet, so jobs cannot be managed.</p>;
  } else if (!ready) {
    body = <p className="muted">Loading…</p>;
  } else if (!user) {
    body = <p className="notice">Please <Link href="/signin">sign in</Link> with your team account.</p>;
  } else if (!isStaff) {
    body = (
      <p className="notice">
        This page is for the TEQFIN team. Your account is not set as staff yet: ask an admin to give you access.
      </p>
    );
  } else {
    body = (
      <>
        {isAdmin && (
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === "jobs"} className={tab === "jobs" ? "tab on" : "tab"} onClick={() => setTab("jobs")}>Jobs</button>
            <button role="tab" aria-selected={tab === "team"} className={tab === "team" ? "tab on" : "tab"} onClick={() => setTab("team")}>Team</button>
          </div>
        )}
        {tab === "team" && isAdmin ? <TeamTab me={user.id} /> : <JobsTab />}
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="page wide">
        <section className="panel">
          <p className="muted"><Link href="/">← Back to the website</Link></p>
          <h1 className="page-title">Team dashboard</h1>
          {body}
        </section>
      </main>
    </>
  );
}
