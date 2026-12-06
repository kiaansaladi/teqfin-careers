"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { categories, statusLabels } from "../../lib/data";
import Dashboard from "../../components/Dashboard";
import TasksTab from "../../components/TasksTab";
import OutreachTab from "../../components/OutreachTab";
import WeeklyReport from "../../components/WeeklyReport";
import CompaniesTab from "../../components/CompaniesTab";
import CertificationsTab from "../../components/CertificationsTab";
import AttendanceBar from "../../components/AttendanceBar";
import DailyReportTab from "../../components/DailyReportTab";
import AttendanceTab from "../../components/AttendanceTab";
import HomeSummary from "../../components/HomeSummary";
import "../team.css";
import { jobPath } from "../../lib/jobs";
import { SENIORITY, WORK_MODES } from "../../lib/filters";
import { useCertFilterGroups } from "../../lib/certifications";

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
  featured: false,
  salary_min: "",
  salary_max: "",
  seniority: "",
  work_mode: "",
  certifications: [],
  other_certs: "",
};

function toWholeNumber(v) {
  const n = Number(String(v).replace(/[^\d.]/g, ""));
  return String(v).trim() && Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

function JobForm({ initial, onSaved, onCancel, canFeature, canFilter }) {
  const certGroups = useCertFilterGroups();
  const [job, setJob] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setJob({ ...job, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    const salary_min = toWholeNumber(job.salary_min);
    const salary_max = toWholeNumber(job.salary_max);
    if (canFilter && salary_min && salary_max && salary_min > salary_max) {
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
      // Only sent once 12_featured_jobs.sql has added the column.
      ...(canFeature ? { featured: !!job.featured } : {}),
      // Only sent once 06_job_filters.sql has added the columns.
      ...(canFilter
        ? {
            salary_min,
            salary_max,
            seniority: job.seniority || null,
            work_mode: job.work_mode || null,
            certifications: [...new Set([...job.certifications, ...otherCerts])],
          }
        : {}),
    };
    const query = job.id
      ? supabase.from("jobs").update({ ...row, updated_at: new Date().toISOString() }).eq("id", job.id)
      : supabase.from("jobs").insert(row);
    const { error } = await query;
    if (!error && row.status === "published") {
      // A company typed here for the first time is added to Team dashboard → Companies, so it shows on the
      // Companies page. If it is already there (shown or hidden), nothing changes.
      const { error: companyError } = await supabase.from("employers").insert({ name: row.company });
      if (companyError && companyError.code !== "23505" && !["42P01", "PGRST205"].includes(companyError.code)) {
        console.error("Could not add the company:", companyError.message);
      }
    }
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
        <label><span>Salary text <span className="muted">(shown on the job, any currency)</span></span>
          <input placeholder="e.g. AED 15,000 – 22,000" value={job.salary} onChange={set("salary")} />
        </label>
      </div>
      {canFilter ? (
        <>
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
        </>
      ) : (
        <p className="muted">Salary in AED, seniority, work style and certifications: not switched on yet. Run 06_job_filters.sql in Supabase first.</p>
      )}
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
      {canFilter && (
        <fieldset className="cert-picker">
          <legend>Required certifications <span className="muted">(tick all that apply)</span></legend>
          {certGroups.map((g) => (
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
      )}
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
      <label className="check">
        <input type="checkbox" disabled={!canFeature} checked={!!job.featured} onChange={(e) => setJob({ ...job, featured: e.target.checked })} />
        <span>
          Featured job (shown in the big “Featured jobs” row at the top of the job list)
          {!canFeature && <span className="muted"> Not switched on yet: run 12_featured_jobs.sql in Supabase first.</span>}
        </span>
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
  const certGroups = useCertFilterGroups();
  const knownCerts = certGroups.flatMap((g) => g.items);
  const [jobs, setJobs] = useState(null);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  // false until 12_featured_jobs.sql has been run on this database
  const [canFeature, setCanFeature] = useState(false);
  // false until 06_job_filters.sql has been run on this database
  const [canFilter, setCanFilter] = useState(false);

  const load = useCallback(async () => {
    const cols = "id, title, company, location, type, salary, category, skills, description, status, visa_sponsored, apply_url, created_at, applications(count)";
    const query = (c) => supabase.from("jobs").select(c).order("created_at", { ascending: false });
    // Optional columns, added by 12_featured_jobs.sql and 06_job_filters.sql. Try with both, then fewer.
    const FILTER_COLS = "salary_min, salary_max, seniority, work_mode, certifications";
    const tries = [
      { feature: true, filter: true },
      { feature: false, filter: true },
      { feature: true, filter: false },
      { feature: false, filter: false },
    ];
    let data, error, used;
    for (const t of tries) {
      const extra = [t.feature && "featured", t.filter && FILTER_COLS].filter(Boolean).join(", ");
      ({ data, error } = await query(extra ? `${cols}, ${extra}` : cols));
      used = t;
      if (error?.code !== "42703") break;
    }
    if (error) setError(error.message);
    else {
      setJobs(data);
      setCanFeature(used.feature);
      setCanFilter(used.filter);
    }
  }, []);

  async function toggleFeatured(j) {
    setError("");
    const featured = !j.featured;
    const { error } = await supabase.from("jobs").update({ featured, updated_at: new Date().toISOString() }).eq("id", j.id);
    if (error) setError(error.message);
    else {
      setMessage(featured ? `"${j.title}" is now a featured job.` : `"${j.title}" is no longer featured.`);
      load();
    }
  }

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
        canFeature={canFeature}
        canFilter={canFilter}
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
        <p className="muted empty-note">No jobs yet. Click “Add job” to post the first one.</p>
      ) : (
        <div className="table-wrap">
          <table className="table stack">
            <thead>
              <tr><th>Job</th><th>Location</th><th>Status</th><th>Applicants</th><th className="hide-sm">Posted</th><th><span className="sr">Actions</span></th></tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td><strong>{j.title}</strong>{j.featured && <span className="badge featured-badge">★ Featured</span>}<br /><span className="muted">{j.company}</span></td>
                  <td>{j.location}</td>
                  <td><span className={j.status === "published" ? "badge ok" : "badge"}>{j.status === "published" ? "Published" : "Draft"}</span></td>
                  <td data-label="Applicants">
                    <button className="link" onClick={() => onShowApplicants(j.id)}>
                      {j.applications?.[0]?.count ?? 0}
                    </button>
                  </td>
                  <td className="muted hide-sm" data-label="Posted">{new Date(j.created_at).toLocaleDateString()}</td>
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
                        featured: !!j.featured,
                        salary_min: j.salary_min ?? "",
                        salary_max: j.salary_max ?? "",
                        seniority: j.seniority || "",
                        work_mode: j.work_mode || "",
                        certifications: (j.certifications || []).filter((c) => knownCerts.includes(c)),
                        other_certs: (j.certifications || []).filter((c) => !knownCerts.includes(c)).join(", "),
                        skills: (j.skills || []).join(", "),
                      });
                    }}>Edit</button>
                    {j.status === "published" && (
                      <Link className="link" href={jobPath(j)} target="_blank">View</Link>
                    )}
                    {canFeature && (
                      <button className="link" onClick={() => toggleFeatured(j)}>{j.featured ? "Unfeature" : "Feature"}</button>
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
        <p className="muted empty-note">No applications yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table stack">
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
                  <td data-label="CV">{a.cv_path ? <button className="link" onClick={() => openCv(a)}>Open CV</button> : <span className="muted">None</span>}</td>
                  <td>
                    <select aria-label={`Status for ${a.full_name}`} value={a.status} onChange={(e) => setStatus(a, e.target.value)}>
                      {Object.entries(statusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </td>
                  <td className="muted hide-sm" data-label="Applied">{new Date(a.created_at).toLocaleDateString()}</td>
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
const roleWhat = {
  seeker: "They will lose access to the team dashboard and become a normal job seeker.",
  staff: "They will get the team dashboard and can add, edit and delete jobs, tasks, companies and outreach.",
  admin: "They will get FULL control: they can change anyone's role (including making more admins), see attendance and weekly reports, and manage the whole team.",
};

function TeamTab({ me }) {
  const [people, setPeople] = useState(null);
  const [log, setLog] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("");
  const [pending, setPending] = useState(null); // { p, role }
  const [typed, setTyped] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, email, full_name, role, created_at")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setPeople(data);
    const res = await supabase
      .from("role_changes")
      .select("id, target_email, old_role, new_role, changed_by_email, created_at")
      .order("created_at", { ascending: false })
      .limit(10);
    if (!res.error) setLog(res.data || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function ask(p, role) {
    setError("");
    setMessage("");
    setTyped("");
    if (role !== p.role) setPending({ p, role });
  }

  async function confirmChange() {
    const { p, role } = pending;
    setSaving(true);
    const { error } = await supabase.rpc("set_user_role", { target: p.id, new_role: role });
    setSaving(false);
    setPending(null);
    if (error) setError(error.message);
    else {
      setMessage(`${p.full_name || p.email} is now ${roleLabels[role]}.`);
      load();
    }
  }

  const f = filter.trim().toLowerCase();
  const searching = f.length >= 3;
  const all = people || [];
  const shown = searching
    ? all.filter((p) => `${p.email} ${p.full_name}`.toLowerCase().includes(f))
    : all.filter((p) => p.role !== "seeker");
  const seekerCount = all.filter((p) => p.role === "seeker").length;
  const needsTyping = pending && pending.role === "admin";
  const typedOk = !needsTyping || typed.trim().toLowerCase() === (pending.p.email || "").toLowerCase();

  return (
    <>
      <div className="panel-head col">
        <h2>Team and accounts</h2>
        <p className="muted">
          To add a team member: ask them to create an account on the website, then search for their email here and set
          them to “Staff”. Staff can add, edit and remove jobs. Admins can also manage the team.
        </p>
      </div>
      <label className="form search-people">
        <span className="sr">Search people</span>
        <input placeholder="Search by name or email (3+ letters)" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </label>
      <p className="muted small-text">
        {searching
          ? "Showing everyone who matches your search, including job seekers. Check the email carefully before changing a role."
          : `Showing the team only (staff and admins). ${seekerCount} job seeker account${seekerCount === 1 ? " is" : "s are"} hidden: search for an email to find one.`}
      </p>
      {message && <p className="success" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {pending && (
        <div className="role-confirm" role="dialog" aria-modal="false" aria-labelledby="role-confirm-title">
          <p id="role-confirm-title" className="role-confirm-title">
            Change <strong>{pending.p.email}</strong> from {roleLabels[pending.p.role]} to <strong>{roleLabels[pending.role]}</strong>?
          </p>
          <p>{roleWhat[pending.role]}</p>
          {needsTyping && (
            <label className="form">
              <span>To confirm, type their email exactly: <strong>{pending.p.email}</strong></span>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoFocus />
            </label>
          )}
          <div className="role-confirm-actions">
            <button className="btn primary small" disabled={!typedOk || saving} onClick={confirmChange}>
              {saving ? "Saving…" : `Yes, make them ${roleLabels[pending.role]}`}
            </button>
            <button className="btn ghost small" onClick={() => setPending(null)} disabled={saving}>Cancel</button>
          </div>
        </div>
      )}

      {!people ? (
        <p className="muted">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="muted">{searching ? "Nobody matches that search." : "No staff or admins yet."}</p>
      ) : (
        <div className="table-wrap">
          <table className="table stack">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id}>
                  <td>{p.full_name || <span className="muted">(no name)</span>}</td>
                  <td className="muted">{p.email}</td>
                  <td>
                    {p.id === me ? (
                      <span>{roleLabels[p.role]} (you)</span>
                    ) : (
                      <select
                        aria-label={`Role for ${p.email}`}
                        value={pending && pending.p.id === p.id ? pending.role : p.role}
                        onChange={(e) => ask(p, e.target.value)}
                        disabled={saving}
                      >
                        {Object.entries(roleLabels).map(([v, l]) => (
                          <option key={v} value={v} disabled={p.role === "seeker" && v === "admin"}>
                            {p.role === "seeker" && v === "admin" ? "Admin (make Staff first)" : l}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {log.length > 0 && (
        <>
          <h3 className="form-section">Recent role changes</h3>
          <ul className="role-log">
            {log.map((l) => (
              <li key={l.id}>
                <span className="muted">{new Date(l.created_at).toLocaleString()}</span>{" "}
                {l.changed_by_email || "Someone"} changed <strong>{l.target_email}</strong> from{" "}
                {roleLabels[l.old_role] || l.old_role} to <strong>{roleLabels[l.new_role] || l.new_role}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

export default function Admin() {
  const { ready, configured, user, profile, isStaff, isAdmin } = useAuth();
  const [tab, setTabState] = useState("tasks");
  const [jobFilter, setJobFilter] = useState(null);
  const [attendanceVersion, setAttendanceVersion] = useState(0);
  const tabs = [["tasks", "Tasks"], ["daily", "Daily report"], ["outreach", "Outreach"], ["overview", "Overview"], ["jobs", "Jobs"], ["companies", "Companies"], ["certifications", "Certifications"], ["applications", "Applications"], ...(isAdmin ? [["attendance", "Attendance"], ["report", "Weekly report"], ["team", "Team"]] : [])];

  // Keep the open tab in the address (e.g. /admin#jobs) so a reload or a shared link opens the same tab.
  useEffect(() => {
    const fromHash = window.location.hash.slice(1);
    if (["tasks", "daily", "outreach", "overview", "jobs", "companies", "certifications", "applications", "attendance", "report", "team"].includes(fromHash)) setTabState(fromHash);
  }, []);
  function setTab(id) {
    setTabState(id);
    window.history.replaceState(null, "", id === "tasks" ? "/admin" : `/admin#${id}`);
  }

  let body;
  if (!configured) {
    body = <p className="notice">The website is not connected to Supabase yet, so jobs cannot be managed.</p>;
  } else if (!ready) {
    body = <p className="muted">Loading…</p>;
  } else if (!user) {
    body = <p className="notice">Please <Link href="/signin?next=/admin">sign in</Link> with your team account.</p>;
  } else if (!isStaff) {
    body = (
      <p className="notice">
        This page is for the TEQFIN team. Your account ({user.email}) is not set as staff yet: ask an admin
        to give you access in Team dashboard → Team, then reload this page.
      </p>
    );
  } else {
    body = (
      <>
        <AttendanceBar me={user.id} version={attendanceVersion} onChange={() => setAttendanceVersion((v) => v + 1)} />
        <HomeSummary me={user.id} name={profile?.full_name} onGo={setTab} refreshKey={tab} />
        <div className="tabs" role="tablist">
          {tabs.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "tab on" : "tab"} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        {tab === "tasks" ? (
          <TasksTab me={user.id} isAdmin={isAdmin} />
        ) : tab === "daily" ? (
          <DailyReportTab me={user.id} isAdmin={isAdmin} onCheckedOut={() => setAttendanceVersion((v) => v + 1)} />
        ) : tab === "attendance" && isAdmin ? (
          <AttendanceTab />
        ) : tab === "outreach" ? (
          <OutreachTab me={user.id} isAdmin={isAdmin} />
        ) : tab === "overview" ? (
          <Dashboard />
        ) : tab === "companies" ? (
          <CompaniesTab isAdmin={isAdmin} />
        ) : tab === "certifications" ? (
          <CertificationsTab isAdmin={isAdmin} />
        ) : tab === "report" && isAdmin ? (
          <WeeklyReport />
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
          <p className="muted admin-back"><Link href="/">← Back to the website</Link></p>
          <h1 className="page-title">Team dashboard</h1>
          {body}
        </section>
      </main>
    </>
  );
}
