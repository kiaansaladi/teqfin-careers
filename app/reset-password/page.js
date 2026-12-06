"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "../../components/AuthShell";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";

// The emailed reset link signs the person in, then they choose a new password here.
export default function ResetPassword() {
  const router = useRouter();
  const { ready, user } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Please use a password of at least 8 characters.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error.message);
    else router.push("/");
  }

  return (
    <AuthShell title="Choose a new password">
      {!ready ? (
        <p className="muted">Loading…</p>
      ) : !user ? (
        <p className="notice">This reset link has expired or was already used. Please ask for a new one.</p>
      ) : (
        <form className="form" onSubmit={submit}>
          <label>
            <span>New password <span className="muted">(at least 8 characters)</span></span>
            <input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save new password"}</button>
        </form>
      )}
    </AuthShell>
  );
}
