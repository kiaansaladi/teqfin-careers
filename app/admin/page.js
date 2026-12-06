"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { categories, statusLabels } from "../../lib/data";
import Dashboard from "../../components/Dashboard";
import { CERTIFICATIONS, ALL_CERTIFICATIONS, SENIORITY, WORK_MODES } from "../../lib/filters";
import { jobPath } from "../../lib/jobs";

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
  visa_sponsored: false,
  apply_url: "",
  salary_min: "",
  salary_max: "",
  seniority: "",
  work_mode: "",
  certifications: [],
  other_certs: "",
};

// Database not updated yet (supabase/06_job_filters.sql not run): column missing.
const isMissingColumn = (error) => error?.code === "42703" || error?.code === "PGRST204";
const FILTER_SQL_HINT =
  "The database is missing the new filter fields. Ask the admin to run supabase/06_job_filters.sql first.";

function toWholeNumber(v) {
  const n = Number(String(v).replace(/[^\d.]/g, ""));
  return String(v).trim() && Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

function JobForm({ initial, onSaved, onCancel }) {
  const [job, setJob] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setJob({ ...job, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    const salary_min = toWholeNumber(job.salary_min);
    const salary_max = toWholeNumber(job.salary_max);
    if (salary_min && salary_max && salary_min > salary_max) {
      setError("The minimum salary is higher than the maximum. Please check the two numbers.");
      return;
    }
    const otherCerts = job.other_certs.split(",").map((c) => c.trim()).filter(Boolean);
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
      visa_sponsored: !!job.visa_sponsored,
      apply_url: job.apply_url.trim() || null,
      salary_min,
      salary_max,
      seniority: job.seniority || null,
      work_mode: job.work_mode || null,
      certifications: [...new Set([...job.certifications, ...otherCerts])],
    };
    const query = job.id
      ? supabase.from("jobs").update({ ...row, updated_at: new Date().toISOString() }).eq("id", job.id)
      : supabase.from("jobs").insert(row);
    const { error } = await query;
    setBusy(false);
    if (isMissingColumn(error)) setError(FILTER_SQL_HINT);
    else if (error) setError(error.message);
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
        <label><span>Salary text <span className="muted">(shown on the job, any currency)</span></span>
          <input placeholder="e.g. AED 15,000 – 22,000" value={job.salary} onChange={set("salary")} />
        </label>
      </div>
      <div className="form-row">
        <label><span>Salary from <span className="muted">(AED per month, for the salary filter)</span></span>
          <input inputMode="numeric" placeholder="e.g. 15000" value={job.salary_min ?? ""} onChange={set("salary_min")} />
        </label>
        <label><span>Salary to <span className="muted">(AED per month)</span></span>
          <input inputMode="numeric" placeholder="e.g. 22000" value={job.salary_max ?? ""} onChange={set("salary_max")} />
        </label>
      </div>
      <div className="form-row">
        <label>
          Seniority
          <select value={job.seniority || ""} onChange={set("seniority")}>
            <option value="">Not set</option>
            {SENIORITY.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </label>
        <label>
          Work style
          <select value={job.work_mode || ""} onChange={set("work_mode")}>
            <option value="">Not set</option>
            {WORK_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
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
      <fieldset className="cert-picker">
        <legend>Required certifications <span className="muted">(tick all that apply)</span></legend>
        {CERTIFICATIONS.map((g) => (
          <div key={g.group} className="cert-picker-group">
            <p className="muted">{g.group}</p>
            {g.items.map((c) => (
              <label key={c} className="check">
                <input
                  type="checkbox"
                  checked={job.certifications.includes(c)}
                  onChange={(e) =>
                    setJob({
                      ...job,
                      certifications: e.target.checked
                        ? [...job.certifications, c]
                        : job.certifications.filter((x) => x !== c),
                    })
                  }
                />
                {c}
              </label>
            ))}
          </div>
        ))}
        <label><span>Other certifications <span className="muted">(separate with commas)</span></span>
          <input placeholder="e.g. NCA ECC, CBUAE" value={job.other_certs} onChange={set("other_certs")} />
        </label>
      </fieldset>
      <label>Description
        <textarea rows={6} value={job.description} onChange={set("description")} />
      </label>
      <label>
        <span>Original job link <span className="muted">(optional: where you found the job. If filled in, “Apply” opens this link)</span></span>
        <input type="url" placeholder="https://careers.example.com/jobs/123" value={job.apply_url} onChange={set("apply_url")} />
      </label>
      <label className="check">
        <input type="checkbox" checked={!!job.visa_sponsored} onChange={(e) => setJob({ ...job, visa_sponsored: e.target.checked })} />
        Employer sponsors the UAE work visa (shows under “UAE Visa Jobs”)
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

function JobsTab({ onShowApplicants }) {
  const [jobs, setJobs] = useState(null);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const base = "id, title, company, location, type, salary, category, skills, description, status, visa_sponsored, apply_url, created_at, applications(count)";
    const read = (cols) => supabase.from("jobs").select(cols).order("created_at", { ascending: false });
    let { data, error } = await read(`${base}, salary_min, salary_max, seniority, work_mode, certifications`);
    if (isMissingColumn(error)) ({ data, error } = await read(base));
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
              <tr><th>Job</th><th>Location</th><th>Status</th><th>Applicants</th><th className="hide-sm">Posted</th><th><span className="sr">Actions</span></th></tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td><strong>{j.title}</strong><br /><span className="muted">{j.company}</span></td>
                  <td>{j.location}</td>
                  <td><span className={j.status === "published" ? "badge ok" : "badge"}>{j.status === "published" ? "Published" : "Draft"}</span></td>
                  <td>
                    <button className="link" onClick={() => onShowApplicants(j.id)}>
                      {j.applications?.[0]?.count ?? 0}
                    </button>
                  </td>
                  <td className="muted hide-sm">{new Date(j.created_at).toLocaleDateString()}</td>
                  <td className="row-actions">
                    <button className="link" onClick={() => {
                      setMessage("");
                      setEditing({
                        ...emptyJob,
                        ...j,
                        applications: undefined,
                        salary: j.salary || "",
                        description: j.description || "",
                        apply_url: j.apply_url || "",
                        skills: (j.skills || []).join(", "),
                        salary_min: j.salary_min ?? "",
                        salary_max: j.salary_max ?? "",
                        seniority: j.seniority || "",
                        work_mode: j.work_mode || "",
                        certifications: (j.certifications || []).filter((c) => ALL_CERTIFICATIONS.includes(c)),
                        other_certs: (j.certifications || []).filter((c) => !ALL_CERTIFICATIONS.includes(c)).join(", "),
                      });
                    }}>Edit</button>
                    {j.status === "published" && (
                      <Link className="link" href={jobPath(j)} target="_blank">View</Link>
                    )}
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

function ApplicationsTab({ jobFilter, setJobFilter }) {
  const [apps, setApps] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    let q = supabase
      .from("applications")
      .select("id, job_id, full_name, email, phone, cover_letter, cv_path, status, created_at, jobs(title, company)")
      .order("created_at", { ascending: false });
    if (jobFilter) q = q.eq("job_id", jobFilter);
    if (statusFilter) q = q.eq("status", statusFilter);
    const { data, error } = await q;
    if (error) setError(error.message);
    else setApps(data);
  }, [jobFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    supabase
      .from("jobs")
      .select("id, title, company")
      .order("created_at", { ascending: false })
      .then(({ data }) => setJobs(data || []));
  }, []);

  async function setStatus(a, status) {
    setError("");
    const { error } = await supabase
      .from("applications")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", a.id);
    if (error) setError(error.message);
    else load();
  }

  async function openCv(a) {
    setError("");
    const { data, error } = await supabase.storage.from("cvs").createSignedUrl(a.cv_path, 60);
    if (error) setError(`Could not open the CV: ${error.message}`);
    else window.open(data.signedUrl, "_blank", "noopener");
  }

  return (
    <>
      <div className="panel-head">
        <h2>Applications {apps && <span className="muted">({apps.length})</span>}</h2>
      </div>
      <div className="form filters">
        <label>
          Job
          <select value={jobFilter || ""} onChange={(e) => setJobFilter(e.target.value ? Number(e.target.value) : null)}>
            <option value="">All jobs</option>
            {jobs.map((j) => <option key={j.id} value={j.id}>{j.title} ({j.company})</option>)}
          </select>
        </label>
        <label>
          Status
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Any status</option>
            {Object.entries(statusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!apps ? (
        <p className="muted">Loading…</p>
      ) : apps.length === 0 ? (
        <p className="muted">No applications yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Applicant</th><th>Job</th><th>CV</th><th>Status</th><th className="hide-sm">Applied</th></tr></thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.full_name}</strong><br />
                    <a className="muted" href={`mailto:${a.email}`}>{a.email}</a>
                    {a.phone && <><br /><span className="muted">{a.phone}</span></>}
                    {a.cover_letter && (
                      <details className="job-desc">
                        <summary>Cover letter</summary>
                        <p>{a.cover_letter}</p>
                      </details>
                    )}
                  </td>
                  <td>{a.jobs?.title}<br /><span className="muted">{a.jobs?.company}</span></td>
                  <td>{a.cv_path ? <button className="link" onClick={() => openCv(a)}>Open CV</button> : <span className="muted">None</span>}</td>
                  <td>
                    <select aria-label={`Status for ${a.full_name}`} value={a.status} onChange={(e) => setStatus(a, e.target.value)}>
                      {Object.entries(statusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </td>
                  <td className="muted hide-sm">{new Date(a.created_at).toLocaleDateString()}</td>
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
  const [tab, setTab] = useState("overview");
  const [jobFilter, setJobFilter] = useState(null);
  const tabs = [["overview", "Overview"], ["jobs", "Jobs"], ["applications", "Applications"], ...(isAdmin ? [["team", "Team"]] : [])];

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
        <div className="tabs" role="tablist">
          {tabs.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "tab on" : "tab"} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        {tab === "overview" ? (
          <Dashboard />
        ) : tab === "team" && isAdmin ? (
          <TeamTab me={user.id} />
        ) : tab === "applications" ? (
          <ApplicationsTab jobFilter={jobFilter} setJobFilter={setJobFilter} />
        ) : (
          <JobsTab onShowApplicants={(id) => { setJobFilter(id); setTab("applications"); }} />
        )}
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
