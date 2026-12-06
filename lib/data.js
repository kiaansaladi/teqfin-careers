// Sample data for the test build. All companies and jobs below are made up.
// Later this file is replaced by real data from the database.

export const categories = [
  { id: "all", label: "All IT Jobs" },
  { id: "cybersecurity", label: "Cybersecurity" },
  { id: "fintech", label: "FinTech" },
  { id: "ai-data", label: "AI & Data" },
  { id: "cloud-devops", label: "Cloud & DevOps" },
  { id: "software", label: "Software Development" },
  { id: "grc", label: "IT Governance / Risk & Compliance" },
];

export const jobs = [
  { id: 1, title: "Cybersecurity Analyst (SOC)", company: "Example Digital Tech", visa_sponsored: true, location: "Dubai", type: "Full-time", salary: "AED 12,000 – 18,000", category: "cybersecurity", posted: "2h ago", skills: ["SIEM", "Incident response", "Security+"], seniority: "junior", work_mode: "on-site", certifications: ["CompTIA Security+"], salary_min: 12000, salary_max: 18000 },
  { id: 2, title: "FinTech Product Manager", company: "Sample FinTech Solutions", location: "Abu Dhabi", type: "Full-time", salary: "AED 20,000 – 30,000", category: "fintech", posted: "4h ago", skills: ["Payments", "Product roadmap", "Agile"], seniority: "manager", work_mode: "hybrid", certifications: [], salary_min: 20000, salary_max: 30000 },
  { id: 3, title: "IT Risk & Compliance Specialist", company: "Demo Payments Group", location: "Dubai", type: "Full-time", salary: "AED 16,000 – 24,000", category: "grc", posted: "5h ago", skills: ["ISO 27001", "CISA", "Risk assessment"], seniority: "mid", work_mode: "hybrid", certifications: ["CISA"], salary_min: 16000, salary_max: 24000 },
  { id: 4, title: "Penetration Tester", company: "Example Cyber Labs", visa_sponsored: true, location: "Dubai", type: "Full-time", salary: "AED 15,000 – 25,000", category: "cybersecurity", posted: "8h ago", skills: ["OSCP", "Web security", "Burp Suite"], seniority: "mid", work_mode: "remote", certifications: ["OSCP"], salary_min: 15000, salary_max: 25000 },
  { id: 5, title: "Cloud Security Engineer", company: "Sample Cloud Services", visa_sponsored: true, location: "Abu Dhabi", type: "Full-time", salary: "AED 22,000 – 32,000", category: "cloud-devops", posted: "1d ago", skills: ["AWS", "Kubernetes", "Terraform"], seniority: "senior", work_mode: "hybrid", certifications: [], salary_min: 22000, salary_max: 32000 },
  { id: 6, title: "Payments Backend Developer", company: "Demo Pay Technologies", location: "Dubai", type: "Full-time", salary: "AED 18,000 – 28,000", category: "fintech", posted: "1d ago", skills: ["Node.js", "APIs", "PostgreSQL"], seniority: "senior", work_mode: "on-site", certifications: [], salary_min: 18000, salary_max: 28000 },
  { id: 7, title: "Machine Learning Engineer (Fraud)", company: "Example Risk Analytics", visa_sponsored: true, location: "Dubai", type: "Full-time", salary: "AED 24,000 – 35,000", category: "ai-data", posted: "2d ago", skills: ["Python", "Fraud detection", "MLOps"], seniority: "senior", work_mode: "remote", certifications: [], salary_min: 24000, salary_max: 35000 },
  { id: 8, title: "DevOps Engineer", company: "Sample Bank Technology", location: "Sharjah", type: "Contract", salary: "AED 14,000 – 20,000", category: "cloud-devops", posted: "2d ago", skills: ["CI/CD", "Docker", "Linux"], seniority: "mid", work_mode: "on-site", certifications: [], salary_min: 14000, salary_max: 20000 },
  { id: 9, title: "Full Stack Developer", company: "Demo Digital Wallet", visa_sponsored: true, location: "Dubai", type: "Full-time", salary: "AED 15,000 – 22,000", category: "software", posted: "3d ago", skills: ["React", "Node.js", "Cloud"], seniority: "mid", work_mode: "hybrid", certifications: [], salary_min: 15000, salary_max: 22000 },
  { id: 10, title: "GRC Analyst", company: "Example Assurance Partners", location: "Riyadh", type: "Full-time", salary: "SAR 15,000 – 22,000", category: "grc", posted: "3d ago", skills: ["NESA/IA", "Policy", "Audit"], seniority: "junior", work_mode: "on-site", certifications: [] },
  { id: 11, title: "Data Engineer", company: "Sample Insights", location: "Abu Dhabi", type: "Full-time", salary: "AED 17,000 – 26,000", category: "ai-data", posted: "4d ago", skills: ["SQL", "ETL", "Spark"], seniority: "mid", work_mode: "hybrid", certifications: [], salary_min: 17000, salary_max: 26000 },
  { id: 12, title: "Application Security Engineer", company: "Demo Secure Apps", location: "Doha", type: "Full-time", salary: "QAR 18,000 – 28,000", category: "cybersecurity", posted: "5d ago", skills: ["OWASP", "SAST/DAST", "DevSecOps"], seniority: "lead", work_mode: "remote", certifications: [] },
];

export const assistantTools = [
  { id: "resume", title: "AI Resume Builder", text: "Create a UAE-ready, ATS-friendly resume" },
  { id: "match", title: "Job Match Score", text: "See how well you fit a job" },
  { id: "skillgap", title: "Skill Gap Analysis", text: "Know what to learn to get hired" },
  { id: "certs", title: "Certification Recommendations", text: "Top cybersecurity and FinTech courses for the UAE" },
];

// What job seekers and staff see for each application status.
export const statusLabels = {
  submitted: "New",
  reviewing: "Being reviewed",
  shortlisted: "Shortlisted",
  rejected: "Not selected",
  hired: "Hired",
};

// A steady colour per company, for the round logo badges.
const LOGO_COLORS = [
  ["#efeaff", "#5b35d5"],
  ["#e3f0ff", "#1f5fbf"],
  ["#e5f6ef", "#16794a"],
  ["#fff0e0", "#9a5400"],
  ["#fde8ef", "#a8244f"],
  ["#e6f6f8", "#0f6e7a"],
];
export function logoStyle(name = "") {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [background, color] = LOGO_COLORS[h % LOGO_COLORS.length];
  return { background, color };
}
export function initials(name = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}
