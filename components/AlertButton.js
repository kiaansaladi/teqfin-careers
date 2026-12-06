"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { categories } from "../lib/data";
import { cleanAlertFilters, describeAlert } from "../lib/filters";

const catLabels = Object.fromEntries(categories.map((c) => [c.id, c.label]));

// "Email me new jobs like these": saves the current search and filters as a job alert.
export default function AlertButton({ filters }) {
  const { ready, configured, user } = useAuth();
  const [state, setState] = useState("idle"); // idle | saving | saved | error
  const [error, setError] = useState("");
  const clean = cleanAlertFilters(filters);
  const summary = describeAlert(clean, catLabels);

  if (!configured || !ready) return null;

  if (!user) {
    return (
      <p className="alert-cta">
        <span aria-hidden="true">✉</span>{" "}
        <Link href="/signin?next=%2F%23jobs">Sign in</Link> to get new jobs like these by email.
      </p>
    );
  }

  async function save() {
    setState("saving");
    setError("");
    const { error } = await supabase.from("job_alerts").insert({ filters: clean });
    if (error) {
      setState("error");
      setError(
        error.code === "42P01" || error.code === "PGRST205"
          ? "Job alerts are not switched on yet."
          : error.message
      );
    } else setState("saved");
  }

  return (
    <div className="alert-cta" aria-live="polite">
      {state === "saved" ? (
        <span>
          ✓ Alert saved: <strong>{summary}</strong>. We’ll email {user.email} when new jobs match.{" "}
          <Link href="/account#alerts">Manage alerts</Link>
        </span>
      ) : (
        <>
          <button className="btn outline dark small" onClick={save} disabled={state === "saving"}>
            ✉ {state === "saving" ? "Saving…" : "Email me new jobs like these"}
          </button>
          <span className="muted">{summary}</span>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
