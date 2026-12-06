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
export const SENIORITY = [
  { id: "junior", label: "Junior / Entry level" },
  { id: "mid", label: "Mid-level" },
  { id: "senior", label: "Senior" },
  { id: "lead", label: "Lead / Principal" },
  { id: "manager", label: "Manager" },
  { id: "head", label: "Head / Director" },
  { id: "ciso", label: "CISO / C-level" },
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
