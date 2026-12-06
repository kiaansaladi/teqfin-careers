// Helpers for the job pages (/jobs/12-penetration-tester).
// Safe to use in both the browser and the server.

import { createClient } from "@supabase/supabase-js";
import { jobs as sampleJobs, categories } from "./data";

export const JOB_COLUMNS =
  "id, title, company, location, type, salary, category, skills, description, created_at";
const EXTRA_COLUMNS = "visa_sponsored, apply_url";
const FILTER_COLUMNS = "certifications, salary_min, salary_max, seniority, work_mode"; // 06_job_filters.sql

// "Penetration Tester" -> "penetration-tester"
export function slugify(text = "") {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 80)
    .replace(/-+$/, "");
}

// The address of a job's own page, e.g. /jobs/4-penetration-tester
export function jobPath(job) {
  const s = slugify(job.title);
  return `/jobs/${job.id}${s ? `-${s}` : ""}`;
}

// "4-penetration-tester" -> 4
export function idFromSlug(slug = "") {
  const m = /^(\d+)/.exec(String(slug));
  return m ? Number(m[1]) : null;
}

export function categoryLabel(id) {
  return categories.find((c) => c.id === id)?.label || id;
}

// "AED 12,000 – 18,000" -> { currency: "AED", min: 12000, max: 18000 }
export function parseSalary(text) {
  if (!text) return null;
  const m = /([A-Z]{3})\s*([\d,.]+)\s*(?:[–—-]|to)\s*([\d,.]+)/i.exec(text);
  if (m) {
    const min = Number(m[2].replace(/,/g, ""));
    const max = Number(m[3].replace(/,/g, ""));
    if (min > 0 && max >= min) return { currency: m[1].toUpperCase(), min, max };
  }
  const one = /([A-Z]{3})\s*([\d,.]+)/i.exec(text);
  if (one) {
    const v = Number(one[2].replace(/,/g, ""));
    if (v > 0) return { currency: one[1].toUpperCase(), min: v, max: v };
  }
  return null;
}

const COUNTRY_BY_CITY = {
  dubai: "AE", "abu dhabi": "AE", sharjah: "AE", ajman: "AE", "ras al khaimah": "AE",
  fujairah: "AE", "umm al quwain": "AE", "al ain": "AE", uae: "AE", "united arab emirates": "AE",
  riyadh: "SA", jeddah: "SA", dammam: "SA", khobar: "SA", "saudi arabia": "SA", ksa: "SA",
  doha: "QA", qatar: "QA",
  manama: "BH", bahrain: "BH",
  "kuwait city": "KW", kuwait: "KW",
  muscat: "OM", oman: "OM",
};
const CURRENCY_COUNTRY = { AED: "AE", SAR: "SA", QAR: "QA", BHD: "BH", KWD: "KW", OMR: "OM" };

export function countryFor(job) {
  const loc = (job.location || "").toLowerCase();
  for (const [city, code] of Object.entries(COUNTRY_BY_CITY)) {
    if (loc.includes(city)) return code;
  }
  return CURRENCY_COUNTRY[parseSalary(job.salary)?.currency] || "AE";
}

const EMPLOYMENT_TYPE = {
  "full-time": "FULL_TIME",
  "part-time": "PART_TIME",
  contract: "CONTRACTOR",
  internship: "INTERN",
  temporary: "TEMPORARY",
};

function escapeHtml(s = "") {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// A plain description for jobs where the team did not write one.
export function fallbackDescription(job) {
  const parts = [`${job.company} is hiring a ${job.title} in ${job.location}.`];
  if (job.type) parts.push(`Job type: ${job.type}.`);
  if (job.salary) parts.push(`Salary: ${job.salary}.`);
  if (job.skills?.length) parts.push(`Skills: ${job.skills.join(", ")}.`);
  return parts.join(" ");
}

// Google for Jobs structured data. See https://developers.google.com/search/docs/appearance/structured-data/job-posting
export function jobPostingJsonLd(job, pageUrl) {
  const text = job.description?.trim() || fallbackDescription(job);
  const description = text
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const remote = job.work_mode === "remote" || /remote/i.test(job.type || "") || /remote/i.test(job.location || "");
  const country = countryFor(job);

  const data = {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    title: job.title,
    description,
    identifier: { "@type": "PropertyValue", name: "TEQFIN Careers", value: String(job.id) },
    datePosted: new Date(job.created_at || Date.now()).toISOString(),
    hiringOrganization: { "@type": "Organization", name: job.company },
    jobLocation: {
      "@type": "Place",
      address: { "@type": "PostalAddress", addressLocality: job.location, addressCountry: country },
    },
    url: pageUrl,
    directApply: !job.apply_url,
  };
  const employment = EMPLOYMENT_TYPE[(job.type || "").toLowerCase()];
  if (employment) data.employmentType = employment;
  if (remote) {
    data.jobLocationType = "TELECOMMUTE";
    data.applicantLocationRequirements = { "@type": "Country", name: country };
  }
  if (job.skills?.length) data.skills = job.skills.join(", ");
  if (job.certifications?.length) data.qualifications = `Certifications: ${job.certifications.join(", ")}`;

  const pay =
    job.salary_min || job.salary_max
      ? { currency: "AED", min: job.salary_min || job.salary_max, max: job.salary_max || job.salary_min }
      : parseSalary(job.salary);
  if (pay) {
    data.baseSalary = {
      "@type": "MonetaryAmount",
      currency: pay.currency,
      // Salaries on the site are monthly, as is usual in the UAE and GCC.
      value: { "@type": "QuantitativeValue", minValue: pay.min, maxValue: pay.max, unitText: "MONTH" },
    };
  }
  return data;
}

// JSON for a <script> tag, with "<" escaped so text in a job can't end the tag early.
export function jsonForScript(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// Server-side Supabase client. A fresh one per call, so no sign-in is shared between visitors.
function serverClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// One published job, or null. Falls back to sample data when the database keys are not set.
export async function getPublishedJob(id) {
  if (!id) return null;
  const db = serverClient();
  if (!db) {
    const j = sampleJobs.find((s) => s.id === id);
    return j ? { ...j, created_at: new Date().toISOString(), source: "sample" } : null;
  }
  const load = (cols) => db.from("jobs").select(cols).eq("id", id).eq("status", "published").maybeSingle();
  let { data, error } = await load(`${JOB_COLUMNS}, ${EXTRA_COLUMNS}, ${FILTER_COLUMNS}`);
  if (error?.code === "42703") ({ data, error } = await load(`${JOB_COLUMNS}, ${EXTRA_COLUMNS}`));
  if (error?.code === "42703") ({ data, error } = await load(JOB_COLUMNS));
  if (error) {
    console.error("Could not load job", id, error.message);
    throw new Error("Could not load this job right now.");
  }
  return data ? { ...data, skills: data.skills || [], source: "database" } : null;
}

// All published jobs (id, title, dates) for the sitemap.
export async function listPublishedJobs() {
  const db = serverClient();
  if (!db) return sampleJobs.map((j) => ({ id: j.id, title: j.title }));
  const { data, error } = await db
    .from("jobs")
    .select("id, title, created_at")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(5000);
  if (error) {
    console.error("Could not list jobs for the sitemap:", error.message);
    return [];
  }
  return data;
}
