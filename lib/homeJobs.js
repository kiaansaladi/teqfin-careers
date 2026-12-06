// The job list for the home page. Used on the server (app/page.js) and, only as a retry, in the browser.

import { createClient } from "@supabase/supabase-js";
import { jobs as sampleJobs } from "./data";

const BASE = "id, title, company, location, type, salary, category, skills, description, created_at";
const FILTER_COLS = "certifications, salary_min, salary_max, seniority, work_mode"; // 06_job_filters.sql

// Newest columns first; older databases without them fall back to fewer columns.
export const HOME_COLUMN_SETS = [
  `${BASE}, visa_sponsored, apply_url, featured, ${FILTER_COLS}`, // featured = 12_featured_jobs.sql
  `${BASE}, visa_sponsored, apply_url, ${FILTER_COLS}`,
  `${BASE}, visa_sponsored, apply_url, featured`,
  `${BASE}, visa_sponsored, apply_url`,
  BASE,
];

export function timeAgo(iso) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

// { jobs, source }: source is "database", "sample" (no database keys, e.g. local testing) or "error".
export async function loadHomeJobs() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return { jobs: sampleJobs, source: "sample" };
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  let data, error;
  for (const cols of HOME_COLUMN_SETS) {
    ({ data, error } = await db.from("jobs").select(cols).eq("status", "published").order("created_at", { ascending: false }));
    if (error?.code !== "42703") break; // 42703 = a newer optional column is missing: try fewer columns
  }
  if (error) {
    console.error("Could not load jobs:", error.message);
    return { jobs: [], source: "error" };
  }
  return {
    jobs: data.map((j) => ({ ...j, skills: j.skills || [], certifications: j.certifications || [], posted: timeAgo(j.created_at) })),
    source: "database",
  };
}
