"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell from "../../components/AuthShell";
import PasswordInput from "../../components/PasswordInput";
import { supabase } from "../../lib/supabase";
import { safeNext } from "../../lib/safeNext";

function SignInForm() {
  const router = useRouter();
  const rawNext = useSearchParams().get("next");
  const next = safeNext(rawNext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setBusy(false);
      setError(
        error.message === "Email not confirmed"
          ? "Please confirm your email first: open the link we emailed you."
          : "Wrong email or password."
      );
      return;
    }
    // Team members who did not ask for a particular page go straight to their dashboard.
    if (!rawNext) {
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
      if (profile?.role === "staff" || profile?.role === "admin") {
        router.push("/admin");
        return;
      }
    }
    router.push(next);
  }

  return (
    <AuthShell title="Sign in" subtitle="Welcome back. Sign in to save jobs, apply and follow your applications.">
      <form className="form" onSubmit={submit}>
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <PasswordInput autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="auth-links">
        <Link href="/forgot-password">Forgot password?</Link>
        <span>New here? <Link href={next === "/" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`}>Create an account</Link></span>
      </p>
    </AuthShell>
  );
}

export default function SignIn() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
