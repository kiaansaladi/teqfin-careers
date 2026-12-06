"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const ALLOWED_EXT = ["pdf", "doc", "docx"];

function ApplyForm() {
  const jobId = Number(useSearchParams().get("job"));
  const { ready, configured, user, profile } = useAuth();
  const [job, setJob] = useState(undefined); // undefined = loading, null = not found
  const [already, setAlready] = useState(false);
  const [form, setForm] = useState({ full_name: "", phone: "", cover_letter: "" });
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!supabase || !jobId) {
      setJob(null);
      return;
    }
    supabase
      .from("jobs")
      .select("id, title, company, location, status, apply_url")
      .eq("id", jobId)
      .eq("status", "published")
      .maybeSingle()
      .then(({ data }) => setJob(data || null));
  }, [jobId]);

  useEffect(() => {
    if (!user || !jobId) return;
    supabase
      .from("applications")
      .select("id")
      .eq("job_id", jobId)
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => setAlready(!!data));
  }, [user, jobId]);

  useEffect(() => {
    if (profile?.full_name) setForm((f) => (f.full_name ? f : { ...f, full_name: profile.full_name }));
  }, [profile]);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!file) {
      setError("Please attach your CV.");
      return;
    }
    const ext = file.name.split(".").pop().toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) {
      setError("Your CV must be a PDF or Word file.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Your CV is too big. The limit is 5 MB.");
      return;
    }
    setBusy(true);
    const path = `${user.id}/${Date.now()}-cv.${ext}`;
    const up = await supabase.storage.from("cvs").upload(path, file, { contentType: file.type || undefined });
    if (up.error) {
      setBusy(false);
      setError(`Could not upload your CV: ${up.error.message}`);
      return;
    }
    const { error } = await supabase.from("applications").insert({
      job_id: jobId,
      full_name: form.full_name.trim(),
      email: user.email,
      phone: form.phone.trim() || null,
      cover_letter: form.cover_letter.trim() || null,
      cv_path: path,
    });
    setBusy(false);
    if (error) {
      await supabase.storage.from("cvs").remove([path]);
      setError(error.code === "23505" ? "You have already applied for this job." : error.message);
      return;
    }
    setDone(true);
  }

  if (!configured) return <p className="notice">Applying is not switched on yet: the website is not connected to Supabase.</p>;
  if (job === undefined || !ready) return <p className="muted">Loading…</p>;
  if (job === null) return <p className="notice">This job is no longer available. <Link href="/#jobs">See other jobs</Link></p>;

  const header = (
    <>
      <h1>Apply: {job.title}</h1>
      <p className="muted apply-sub">{job.company} · {job.location}</p>
    </>
  );

  if (job.apply_url) {
    return (
      <>
        {header}
        <p className="notice">
          This job is advertised on the company’s own website.{" "}
          <a href={job.apply_url} target="_blank" rel="noopener noreferrer">Apply there ↗</a>
        </p>
      </>
    );
  }

  if (!user) {
    const next = encodeURIComponent(`/apply?job=${job.id}`);
    return (
      <>
        {header}
        <p className="notice">
          Please <Link href={`/signin?next=${next}`}>sign in</Link> or{" "}
          <Link href={`/signup?next=${next}`}>create a free account</Link> to apply.
        </p>
      </>
    );
  }

  if (done || already) {
    return (
      <>
        {header}
        <p className="success">
          {done ? "Your application has been sent. " : "You have already applied for this job. "}
          You can follow it on <Link href="/account">My account</Link>.
        </p>
      </>
    );
  }

  return (
    <>
      {header}
      <form className="form" onSubmit={submit}>
        <label>Full name<input required autoComplete="name" value={form.full_name} onChange={set("full_name")} /></label>
        <label>Email<input type="email" value={user.email} readOnly disabled /></label>
        <label>Phone <input type="tel" autoComplete="tel" placeholder="e.g. +971 50 123 4567" value={form.phone} onChange={set("phone")} /></label>
        <label>
          <span>CV <span className="muted">(PDF or Word, up to 5 MB)</span></span>
          <input type="file" required accept={ACCEPT} onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
        <label>
          <span>Cover letter <span className="muted">(optional)</span></span>
          <textarea rows={6} value={form.cover_letter} onChange={set("cover_letter")} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? "Sending…" : "Send application"}</button>
      </form>
    </>
  );
}

export default function Apply() {
  return (
    <>
      <Navbar />
      <main className="page apply-page">
        <section className="panel auth-card">
          <p className="muted"><Link href="/#jobs">← Back to jobs</Link></p>
          <Suspense fallback={<p className="muted">Loading…</p>}>
            <ApplyForm />
          </Suspense>
        </section>
      </main>
      <Footer />
    </>
  );
}
