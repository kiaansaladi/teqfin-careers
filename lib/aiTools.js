import { z } from "zod";

// The four AI Career Tools: what each one asks the AI, and the shape of the answer.
// Shared by the server route (app/api/ai/route.js) and the page (app/ai-tools/page.js).

export const DAILY_LIMIT = 20;
// Claude Haiku 5.5: Anthropic's cheapest current model (about $0.10 per million tokens in, $0.50 out).
export const MODEL = "claude-haiku-5-5";
// The longest answer the AI may write per request. Keeps every request to a fraction of a cent.
export const MAX_TOKENS = 3000;

const clip = (s, n) => String(s || "").slice(0, n);

export const tools = {
  match: {
    title: "Job Match Score",
    schema: z.object({
      score: z.number().describe("How well the candidate fits the job, a whole number from 0 to 100"),
      verdict: z.string().describe("One short sentence summary"),
      matched_skills: z.array(z.string()).describe("Skills from the job the candidate clearly has"),
      missing_skills: z.array(z.string()).describe("Important skills from the job the candidate lacks or does not show"),
      tips: z.array(z.string()).describe("3 practical tips to improve the application"),
    }),
    finish: (r) => ({ ...r, score: Math.max(0, Math.min(100, Math.round(Number(r.score) || 0))) }),
    prompt: ({ job, cv }) => `You are a recruiter for IT, cybersecurity and FinTech roles in the UAE and GCC.
Compare the candidate's CV with the job and score the fit from 0 to 100. Be honest and specific.
Only count skills the CV actually shows.

JOB
Title: ${job.title}
Company: ${job.company}
Location: ${job.location}
Category: ${job.category}
Required skills: ${(job.skills || []).join(", ")}
Description: ${clip(job.description, 3000)}

CANDIDATE CV
${clip(cv, 12000)}`,
  },
  skillgap: {
    title: "Skill Gap Analysis",
    schema: z.object({
      summary: z.string().describe("Two sentences on where the person stands"),
      skills_to_learn: z
        .array(z.object({ skill: z.string(), why: z.string(), how: z.string().describe("A concrete way to learn it") }))
        .describe("4 to 6 skills, most important first"),
      timeline: z.string().describe("A realistic timeline to become job-ready"),
    }),
    prompt: ({ role, skills }) => `You are a career coach for tech professionals in the UAE and GCC.
The person wants to become: ${clip(role, 200)}
Their current skills and experience: ${clip(skills, 4000)}
List the most important skills they still need for that role in the UAE job market, and how to learn each.`,
  },
  certs: {
    title: "Certification Recommendations",
    schema: z.object({
      certifications: z
        .array(
          z.object({
            name: z.string(),
            provider: z.string(),
            level: z.string().describe("Entry, Intermediate or Advanced"),
            why: z.string().describe("Why it helps for this goal in the UAE"),
          })
        )
        .describe("3 to 5 certifications, best first"),
      advice: z.string().describe("One or two sentences on what order to take them in"),
    }),
    prompt: ({ role, experience }) => `You are a career coach for IT, cybersecurity and FinTech in the UAE and GCC.
Recommend well-known, real certifications for this person. Only name certifications that genuinely exist.
Target role: ${clip(role, 200)}
Experience: ${clip(experience, 3000)}`,
  },
  resume: {
    title: "AI Resume Builder",
    schema: z.object({
      headline: z.string().describe("A one-line professional headline"),
      summary: z.string().describe("A 3-4 sentence professional summary"),
      experience_bullets: z.array(z.string()).describe("5-7 achievement-focused CV bullet points"),
      key_skills: z.array(z.string()).describe("8-12 ATS-friendly keywords"),
      uae_tips: z.array(z.string()).describe("2-3 tips specific to CVs in the UAE"),
    }),
    prompt: ({ name, role, details }) => `You are an expert CV writer for tech jobs in the UAE.
Write ATS-friendly CV content for ${clip(name, 100) || "the candidate"}, who is targeting: ${clip(role, 200)}.
Use only facts from their notes below; do not invent employers, dates or numbers. Where a number would help, write it in [brackets] for them to fill in.
Their notes:
${clip(details, 6000)}`,
  },
};
