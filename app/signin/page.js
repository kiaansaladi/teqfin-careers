"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell from "../../components/AuthShell";
import PasswordInput from "../../components/PasswordInput";
import GoogleButton from "../../components/GoogleButton";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { safeNext } from "../../lib/safeNext";

function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next");
  const next = safeNext(rawNext);
  const viaGoogle = params.get("via") === "google";
  const { ready, user, isStaff } = useAuth();
  const [googleError, setGoogleError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Coming back from Google: send people on once their session is in, or explain what went wrong.
  useEffect(() => {
    if (!viaGoogle) return;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const problem = params.get("error_description") || hash.get("error_description") || params.get("error") || hash.get("error");
    if (problem) {
      setGoogleError(
        /access_denied|cancel/i.test(problem)
          ? "Google sign-in was cancelled. You can try again, or use your email and password."
          : "Google sign-in didn't work this time. Please try again, or use your email and password."
      );
      return;
    }
    if (!ready || !user) return;
    // Team members who did not ask for a particular page go straight to their dashboard.
    router.replace(!rawNext && isStaff ? "/admin" : next);
  }, [viaGoogle, ready, user, isStaff, rawNext, next, params, router]);

  if (viaGoogle && !googleError) {
    return (
      <AuthShell title="Signing you in…" subtitle="Finishing Google sign-in. This only takes a moment.">
        <p className="muted">One moment…</p>
      </AuthShell>
    );
  }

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
      {googleError && <p className="error" role="alert">{googleError}</p>}
      <GoogleButton next={next} />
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
