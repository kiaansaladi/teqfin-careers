"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "../../components/AuthShell";
import PasswordInput, { matchMessage } from "../../components/PasswordInput";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";

// The emailed reset link signs the person in, then they choose a new password here.
export default function ResetPassword() {
  const router = useRouter();
  const { ready, user } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error.message);
    else router.push("/");
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Type your new password twice to make sure it's right.">
      {!ready ? (
        <p className="muted">Loading…</p>
      ) : !user ? (
        <p className="notice">This reset link has expired or was already used. Please ask for a new one.</p>
      ) : (
        <form className="form" onSubmit={submit}>
          <label>
            <span>New password <span className="muted">(at least 8 characters)</span></span>
            <PasswordInput autoComplete="new-password" required minLength={8} value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} />
          </label>
          <label>
            Confirm new password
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
          <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save new password"}</button>
        </form>
      )}
    </AuthShell>
  );
}
