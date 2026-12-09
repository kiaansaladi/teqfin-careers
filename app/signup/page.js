"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell from "../../components/AuthShell";
import PasswordInput, { matchMessage } from "../../components/PasswordInput";
import GoogleButton from "../../components/GoogleButton";
import { supabase } from "../../lib/supabase";
import { safeNext } from "../../lib/safeNext";

// Plain-English versions of the sign-up errors people are most likely to see.
function friendlyError(error) {
  const m = error.message || "";
  if (/rate limit|too many/i.test(m)) return "Too many tries in a short time. Please wait a few minutes and try again.";
  if (/invalid.*email|email.*invalid/i.test(m)) return "That email address doesn't look right. Please check it and try again.";
  if (/password/i.test(m)) return "Please choose a stronger password: at least 8 characters, mixing letters and numbers.";
  return "Sorry, we couldn't create your account just now. Please try again in a moment.";
}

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
    // Supabase says "User already registered", or (when email confirmation is on) quietly returns
    // a user with no sign-in methods. Either way, the email already has an account.
    const exists =
      error?.code === "user_already_exists" ||
      /already (been )?registered/i.test(error?.message || "") ||
      (!error && data?.user && data.user.identities?.length === 0);
    if (exists) {
      setError("exists");
      return;
    }
    if (error) {
      setError(friendlyError(error));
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
      <GoogleButton next={next} />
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
        {error === "exists" ? (
          <p className="error" role="alert">
            An account with this email already exists.{" "}
            <Link href={next === "/" ? "/signin" : `/signin?next=${encodeURIComponent(next)}`}>Sign in instead</Link>, or{" "}
            <Link href="/forgot-password">reset your password</Link> if you've forgotten it.
          </p>
        ) : (
          error && <p className="error" role="alert">{error}</p>
        )}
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
