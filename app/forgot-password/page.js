"use client";

import { useState } from "react";
import Link from "next/link";
import AuthShell from "../../components/AuthShell";
import { supabase } from "../../lib/supabase";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <AuthShell title="Reset your password" subtitle="Enter your email and we’ll send you a link to choose a new password.">
      {sent ? (
        <p className="notice">If an account exists for <strong>{email}</strong>, we sent a link to set a new password.</p>
      ) : (
        <form className="form" onSubmit={submit}>
          <label>
            Email
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
        </form>
      )}
      <p className="auth-links">
        <Link href="/signin">Back to sign in</Link>
      </p>
    </AuthShell>
  );
}
