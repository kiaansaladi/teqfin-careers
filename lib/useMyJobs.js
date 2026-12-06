"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";

const STORAGE_KEY = "teqfin:savedJobs";

function readLocal() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return []; // storage blocked or corrupt value
  }
}

function writeLocal(ids) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // storage unavailable (private mode, quota): keep in-memory state
  }
}

// Saved jobs and applied jobs for the current visitor.
// Signed in: stored in the database, so they follow the account.
// Signed out: saved jobs are kept in this browser only.
export function useMyJobs() {
  const { ready, user } = useAuth();
  const [saved, setSaved] = useState([]);
  const [applied, setApplied] = useState([]);
  const userId = user?.id;

  useEffect(() => {
    if (!ready) return;
    if (!supabase || !userId) {
      setSaved(readLocal());
      setApplied([]);
      return;
    }
    let cancelled = false;
    (async () => {
      // Move anything saved while signed out into the account, once.
      const local = readLocal();
      // (One at a time, so a job that no longer exists doesn't block the rest.)
      if (local.length) {
        await Promise.all(
          local.map((job_id) =>
            supabase.from("saved_jobs").upsert({ job_id }, { onConflict: "user_id,job_id", ignoreDuplicates: true })
          )
        );
        writeLocal([]);
      }
      const [s, a] = await Promise.all([
        supabase.from("saved_jobs").select("job_id"),
        supabase.from("applications").select("job_id"),
      ]);
      if (cancelled) return;
      if (s.error) console.error("Could not load saved jobs:", s.error.message);
      if (a.error) console.error("Could not load applications:", a.error.message);
      setSaved((s.data || []).map((r) => r.job_id));
      setApplied((a.data || []).map((r) => r.job_id));
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, userId]);

  const toggleSaved = useCallback(
    async (id) => {
      const isSaved = saved.includes(id);
      const next = isSaved ? saved.filter((x) => x !== id) : [...saved, id];
      setSaved(next);
      if (!supabase || !userId) {
        writeLocal(next);
        return;
      }
      const { error } = isSaved
        ? await supabase.from("saved_jobs").delete().eq("job_id", id)
        : await supabase.from("saved_jobs").insert({ job_id: id });
      if (error) {
        console.error("Could not update saved jobs:", error.message);
        setSaved(saved); // undo
      }
    },
    [saved, userId]
  );

  return { saved, applied, toggleSaved };
}
