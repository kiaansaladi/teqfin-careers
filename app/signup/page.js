"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell from "../../components/AuthShell";
import PasswordInput, { matchMessage } from "../../components/PasswordInput";
import { supabase } from "../../lib/supabase";
import { safeNext } from "../../lib/safeNext";

function SignUpForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Please use a password of at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      // The red message under "Confirm password" already explains it; just take them there.
      document.getElementById("confirm-password")?.focus();
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: window.location.origin + next,
      },
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    if (data.session) router.push(next);
    else setSent(true); // email confirmation is switched on
  }

  if (sent) {
    return (
      <AuthShell title="Check your email">
        <p className="notice">
          We sent a link to <strong>{email}</strong>. Open it to confirm your account, then sign in.
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create an account" subtitle="Free for job seekers. Save jobs, apply with your CV and use the AI career tools.">
      <form className="form" onSubmit={submit}>
        <label>
          Full name
          <input autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          <span>Password <span className="muted">(at least 8 characters)</span></span>
          <PasswordInput autoComplete="new-password" required minLength={8} value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} />
        </label>
        <label>
          Confirm password
          <PasswordInput
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => { setConfirm(e.target.value); setError(""); }}
            id="confirm-password"
            invalid={!!matchMessage(password, confirm)}
            aria-describedby="confirm-hint"
          />
          <span id="confirm-hint" className={"field-hint" + (matchMessage(password, confirm) ? " bad" : confirm ? " good" : "")} aria-live="polite">
            {matchMessage(password, confirm) || (confirm ? "Passwords match ✓" : "")}
          </span>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
      </form>
      <p className="auth-links">
        <span>Already have an account? <Link href={next === "/" ? "/signin" : `/signin?next=${encodeURIComponent(next)}`}>Sign in</Link></span>
      </p>
    </AuthShell>
  );
}

export default function SignUp() {
  return (
    <Suspense>
      <SignUpForm />
    </Suspense>
  );
}
