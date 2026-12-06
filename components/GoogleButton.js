"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Asks Supabase whether Google sign-in has been switched on (Authentication > Sign In / Providers > Google).
function useGoogleEnabled() {
  const [enabled, setEnabled] = useState(null); // null = still checking
  useEffect(() => {
    if (!SUPABASE_URL || !SUPABASE_KEY) return setEnabled(false);
    fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => setEnabled(!!s?.external?.google))
      .catch(() => setEnabled(true)); // could not check: let Supabase decide
  }, []);
  return enabled;
}

// "Continue with Google". After Google, people come back to /signin?via=google, which sends them on.
export default function GoogleButton({ next = "/" }) {
  const enabled = useGoogleEnabled();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function go() {
    setError("");
    if (enabled === false) {
      setError("Google sign-in isn't switched on yet. Please use your email and password for now.");
      return;
    }
    setBusy(true);
    const back = new URL("/signin", window.location.origin);
    back.searchParams.set("via", "google");
    if (next !== "/") back.searchParams.set("next", next);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: back.toString(), queryParams: { prompt: "select_account" } },
    });
    if (error) {
      setBusy(false);
      setError("Couldn't open Google sign-in. Please try again, or use your email and password.");
    }
    // On success the browser is already on its way to Google.
  }

  return (
    <div className="oauth">
      <button type="button" className="btn google-btn" onClick={go} disabled={busy}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
          <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
        {busy ? "Opening Google…" : "Continue with Google"}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="or" aria-hidden="true"><span>or</span></div>
    </div>
  );
}
