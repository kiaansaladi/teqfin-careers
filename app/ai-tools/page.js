"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";

const TABS = [
  ["match", "Job Match Score", "See how well you fit a job, and what’s missing"],
  ["skillgap", "Skill Gap Analysis", "Know what to learn to get hired"],
  ["certs", "Certification Recommendations", "The right certifications for your goal"],
  ["resume", "AI Resume Builder", "Turn your notes into UAE-ready CV content"],
];

async function callAi(payload) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || "Something went wrong. Please try again.");
  return body.result;
}

function useRun() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  async function run(payload) {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await callAi(payload));
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }
  return { busy, error, result, run };
}

const Chips = ({ items, kind }) => (
  <p className="tags ai-chips">{items.map((s) => <span key={s} className={kind}>{s}</span>)}</p>
);

function Match({ initialJob }) {
  const [jobs, setJobs] = useState([]);
  const [jobId, setJobId] = useState(initialJob || "");
  const [cv, setCv] = useState("");
  const [pdf, setPdf] = useState(null); // { name, base64 }
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const { busy, error, result, run } = useRun();

  function takeFile(file) {
    setFileError("");
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setFileError("Please choose a PDF file.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setFileError("That PDF is too big. Please use a file under 3 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPdf({ name: file.name, base64: String(reader.result).split(",")[1] });
    reader.onerror = () => setFileError("Could not read that file.");
    reader.readAsDataURL(file);
  }

  useEffect(() => {
    supabase
      .from("jobs")
      .select("id, title, company")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .then(({ data }) => setJobs(data || []));
  }, []);

  const job = jobs.find((j) => String(j.id) === String(jobId));
  const tone = result ? (result.score >= 75 ? "good" : result.score >= 50 ? "mid" : "low") : "";

  return (
    <>
      <form className="form" onSubmit={(e) => { e.preventDefault(); run(pdf ? { tool: "match", jobId: Number(jobId), cvFile: pdf.base64 } : { tool: "match", jobId: Number(jobId), cv }); }}>
        <label>
          Job
          <select required value={jobId} onChange={(e) => setJobId(e.target.value)}>
            <option value="">Choose a job…</option>
            {jobs.map((j) => <option key={j.id} value={j.id}>{j.title} · {j.company}</option>)}
          </select>
        </label>
        <div
          className={dragging ? "dropzone on" : "dropzone"}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); takeFile(e.dataTransfer.files?.[0]); }}
        >
          {pdf ? (
            <p>
              <strong>📄 {pdf.name}</strong>{" "}
              <button type="button" className="link danger" onClick={() => setPdf(null)}>Remove</button>
            </p>
          ) : (
            <>
              <p><strong>Drag your CV (PDF) here</strong></p>
              <label className="btn outline small dark file-btn">
                or choose a file
                <input type="file" accept="application/pdf,.pdf" onChange={(e) => takeFile(e.target.files?.[0])} />
              </label>
              <p className="muted">PDF, up to 3 MB</p>
            </>
          )}
        </div>
        {fileError && <p className="error" role="alert">{fileError}</p>}
        {!pdf && (
          <label>
            <span>Or paste your CV text</span>
            <textarea rows={8} value={cv} onChange={(e) => setCv(e.target.value)} placeholder="Experience, skills, certifications…" />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? "Checking your match…" : "Get my match score"}</button>
      </form>
      {result && (
        <div className="ai-result" aria-live="polite">
          <div className={`score ${tone}`}>
            <strong>{result.score}%</strong>
            <span>match for {job ? job.title : "this job"}</span>
          </div>
          <p className="verdict">{result.verdict}</p>
          {result.matched_skills?.length > 0 && <><h3>✓ Skills you have</h3><Chips items={result.matched_skills} kind="have" /></>}
          {result.missing_skills?.length > 0 && <><h3>Skills to add</h3><Chips items={result.missing_skills} kind="missing" /></>}
          {result.tips?.length > 0 && <><h3>Tips</h3><ul className="checks">{result.tips.map((t) => <li key={t}>{t}</li>)}</ul></>}
          {job && <p><Link className="btn primary small" href={`/apply?job=${job.id}`}>Apply for this job</Link></p>}
        </div>
      )}
    </>
  );
}

function SkillGap() {
  const [role, setRole] = useState("");
  const [skills, setSkills] = useState("");
  const { busy, error, result, run } = useRun();
  return (
    <>
      <form className="form" onSubmit={(e) => { e.preventDefault(); run({ tool: "skillgap", role, skills }); }}>
        <label>Role you want<input required value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. SOC Analyst in Dubai" /></label>
        <label>Your current skills and experience<textarea rows={6} value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="e.g. 2 years IT support, CCNA, basic Python…" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? "Analysing…" : "Show my skill gap"}</button>
      </form>
      {result && (
        <div className="ai-result" aria-live="polite">
          <p className="verdict">{result.summary}</p>
          <ol className="ai-steps">
            {result.skills_to_learn?.map((s) => (
              <li key={s.skill}><strong>{s.skill}</strong><p>{s.why}</p><p className="muted">How: {s.how}</p></li>
            ))}
          </ol>
          <p><strong>Timeline:</strong> {result.timeline}</p>
        </div>
      )}
    </>
  );
}

function Certs() {
  const [role, setRole] = useState("");
  const [experience, setExperience] = useState("");
  const { busy, error, result, run } = useRun();
  return (
    <>
      <form className="form" onSubmit={(e) => { e.preventDefault(); run({ tool: "certs", role, experience }); }}>
        <label>Your goal<input required value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Cloud Security Engineer" /></label>
        <label>Your experience<textarea rows={4} value={experience} onChange={(e) => setExperience(e.target.value)} placeholder="e.g. 3 years as a network engineer, AWS basics" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? "Finding certifications…" : "Recommend certifications"}</button>
      </form>
      {result && (
        <div className="ai-result" aria-live="polite">
          <ul className="card-grid">
            {result.certifications?.map((c) => (
              <li key={c.name} className="panel cert"><h3>{c.name}</h3><p className="muted">{c.provider} · {c.level}</p><p>{c.why}</p></li>
            ))}
          </ul>
          <p className="verdict">{result.advice}</p>
          <p className="muted">Always check details on the certifying body’s official site. See also our <Link href="/certifications">certification guide</Link>.</p>
        </div>
      )}
    </>
  );
}

function Resume() {
  const { profile } = useAuth();
  const [name, setName] = useState(profile?.full_name || "");
  const [role, setRole] = useState("");
  const [details, setDetails] = useState("");
  const { busy, error, result, run } = useRun();
  const text = result
    ? [result.headline, "", result.summary, "", "Experience highlights", ...result.experience_bullets.map((b) => `• ${b}`), "", "Key skills", result.key_skills.join(" · ")].join("\n")
    : "";
  return (
    <>
      <form className="form" onSubmit={(e) => { e.preventDefault(); run({ tool: "resume", name, role, details }); }}>
        <div className="form-row">
          <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label>Target role<input required value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. DevOps Engineer" /></label>
        </div>
        <label>Notes about your experience<textarea rows={8} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Jobs, projects, tools, achievements, education, certifications…" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? "Writing…" : "Write my CV content"}</button>
      </form>
      {result && (
        <div className="ai-result" aria-live="polite">
          <h3>{result.headline}</h3>
          <p>{result.summary}</p>
          <h3>Experience highlights</h3>
          <ul className="checks">{result.experience_bullets.map((b) => <li key={b}>{b}</li>)}</ul>
          <h3>Key skills</h3>
          <Chips items={result.key_skills} kind="have" />
          <h3>UAE tips</h3>
          <ul className="checks">{result.uae_tips.map((b) => <li key={b}>{b}</li>)}</ul>
          <button className="btn outline small dark" onClick={() => navigator.clipboard?.writeText(text)}>Copy CV text</button>
        </div>
      )}
    </>
  );
}

function Tools() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = TABS.some(([id]) => id === params.get("tool")) ? params.get("tool") : "match";
  const { ready, configured, user } = useAuth();

  let body;
  if (!configured) body = <p className="notice">AI tools are not switched on yet.</p>;
  else if (!ready) body = <p className="muted">Loading…</p>;
  else if (!user) {
    const next = encodeURIComponent(`/ai-tools?tool=${tab}${params.get("job") ? `&job=${params.get("job")}` : ""}`);
    body = (
      <p className="notice">
        The AI tools are free for TEQFIN members. Please <Link href={`/signin?next=${next}`}>sign in</Link> or{" "}
        <Link href={`/signup?next=${next}`}>create a free account</Link>.
      </p>
    );
  } else if (tab === "match") body = <Match initialJob={params.get("job")} />;
  else if (tab === "skillgap") body = <SkillGap />;
  else if (tab === "certs") body = <Certs />;
  else body = <Resume />;

  return (
    <>
      <div className="tabs ai-tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "tab on" : "tab"}
            onClick={() => router.replace(`/ai-tools?tool=${id}`, { scroll: false })}>
            {label}
          </button>
        ))}
      </div>
      <p className="muted lead">{TABS.find(([id]) => id === tab)[2]}</p>
      {body}
    </>
  );
}

export default function AiToolsPage() {
  return (
    <>
      <Navbar />
      <main className="page wide ai-page">
        <h1 className="page-title"><span className="ai-badge">AI</span> AI Career Tools</h1>
        <section className="panel">
          <Suspense fallback={<p className="muted">Loading…</p>}>
            <Tools />
          </Suspense>
        </section>
        <p className="muted small-print">AI suggestions can be wrong. Check important details yourself.</p>
      </main>
      <Footer />
    </>
  );
}
