// Lists used by the job filters and the job form in /admin.
// To add a certification, add it to CERTIFICATIONS below (no database change needed).

export const CERTIFICATIONS = [
  { group: "Cyber security", items: ["CISSP", "CISM", "OSCP", "CEH", "CompTIA Security+", "CySA+", "CCSP", "GIAC (GSEC / GCIH)", "OSEP / OSWE", "CRTP"] },
  { group: "Audit, risk & governance", items: ["CISA", "CRISC", "CGEIT", "ISO 27001 Lead Auditor", "ISO 27001 Lead Implementer", "CIPP/E", "CDPSE"] },
  { group: "Cloud & network security", items: ["AWS Security Specialty", "Azure Security Engineer (AZ-500)", "Google Cloud Security Engineer", "CCNP Security"] },
  { group: "Finance & FinTech", items: ["CFA", "FRM", "CAMS", "ACCA", "CPA", "CIA"] },
  { group: "Other", items: ["PMP", "ITIL"] },
];
export const ALL_CERTIFICATIONS = CERTIFICATIONS.flatMap((g) => g.items);

// Stored in the database as the id; people see the label.
// short: the label on job cards, where space is tight.
export const SENIORITY = [
  { id: "junior", label: "Junior / Entry level", short: "Junior" },
  { id: "mid", label: "Mid-level", short: "Mid-level" },
  { id: "senior", label: "Senior", short: "Senior" },
  { id: "lead", label: "Lead / Principal", short: "Lead" },
  { id: "manager", label: "Manager", short: "Manager" },
  { id: "head", label: "Head / Director", short: "Head / Director" },
  { id: "ciso", label: "CISO / C-level", short: "CISO" },
];

export const WORK_MODES = [
  { id: "on-site", label: "On-site" },
  { id: "hybrid", label: "Hybrid" },
  { id: "remote", label: "Remote" },
];

// Monthly salary steps (AED) for the "Salary from / to" filter.
export const SALARY_STEPS = [5000, 10000, 15000, 20000, 25000, 30000, 40000, 50000, 60000, 80000];

export const labelFor = (list, id) => list.find((x) => x.id === id)?.label || "";

export function formatAed(n) {
  return `AED ${Number(n).toLocaleString("en-US")}`;
}

// "AED 15,000 – 25,000 / month" from the numbers, or null if there are none.
export function salaryRange(job) {
  const { salary_min: min, salary_max: max } = job;
  if (min && max) return min === max ? `${formatAed(min)} / month` : `${formatAed(min)} – ${Number(max).toLocaleString("en-US")} / month`;
  if (min) return `From ${formatAed(min)} / month`;
  if (max) return `Up to ${formatAed(max)} / month`;
  return null;
}

// Does a job's salary range overlap what the person is looking for?
// Jobs without a salary in AED are left out once a salary filter is set.
export function salaryMatches(job, from, to) {
  if (!from && !to) return true;
  const min = job.salary_min || job.salary_max;
  const max = job.salary_max || job.salary_min;
  if (!min) return false;
  if (from && max < from) return false;
  if (to && min > to) return false;
  return true;
}

// ---- Job alerts ----
// The filters an alert can hold. Same names as in the home page link (/?cert=OSCP&mode=remote ...).
export const ALERT_FILTER_KEYS = ["category", "q", "location", "cert", "level", "mode", "smin", "smax", "visa"];

// Keep only known, non-empty filters.
export function cleanAlertFilters(f = {}) {
  const out = {};
  for (const k of ALERT_FILTER_KEYS) {
    const v = f[k];
    if (v === undefined || v === null || v === "" || v === false || v === 0 || v === "all") continue;
    out[k] = ["smin", "smax"].includes(k) ? Number(v) : k === "visa" ? true : String(v).trim().slice(0, 100);
  }
  return out;
}

// Does a job match an alert's filters? (Same rules as the job list on the home page.)
export function jobMatches(job, f = {}) {
  if (f.visa && !job.visa_sponsored) return false;
  if (f.category && job.category !== f.category) return false;
  if (f.cert && !(job.certifications || []).includes(f.cert)) return false;
  if (f.level && job.seniority !== f.level) return false;
  if (f.mode && job.work_mode !== f.mode) return false;
  if (!salaryMatches(job, f.smin, f.smax)) return false;
  if (f.location && !(job.location || "").toLowerCase().includes(f.location.toLowerCase())) return false;
  if (f.q) {
    const hay = `${job.title} ${job.company} ${(job.skills || []).join(" ")} ${(job.certifications || []).join(" ")}`.toLowerCase();
    if (!hay.includes(f.q.toLowerCase())) return false;
  }
  return true;
}

// "Cybersecurity · OSCP · Remote · AED 20k+" for an alert.
export function describeAlert(f = {}, categoryLabels = {}) {
  const k = (n) => `${Math.round(n / 1000)}k`;
  const parts = [];
  if (f.category) parts.push(categoryLabels[f.category] || f.category);
  if (f.q) parts.push(`“${f.q}”`);
  if (f.location) parts.push(f.location);
  if (f.cert) parts.push(f.cert);
  if (f.level) parts.push(labelFor(SENIORITY, f.level));
  if (f.mode) parts.push(labelFor(WORK_MODES, f.mode));
  if (f.smin && f.smax) parts.push(`AED ${k(f.smin)}–${k(f.smax)}`);
  else if (f.smin) parts.push(`AED ${k(f.smin)}+`);
  else if (f.smax) parts.push(`up to AED ${k(f.smax)}`);
  if (f.visa) parts.push("Visa sponsored");
  return parts.length ? parts.join(" · ") : "All new jobs";
}
