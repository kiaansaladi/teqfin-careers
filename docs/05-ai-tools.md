# 5. AI Career Tools

The **AI Career Tools** page (`/ai-tools`) offers four tools to signed-in job seekers:

| Tool | What it does |
|---|---|
| Job Match Score | Compares a CV (pasted or a PDF up to 3 MB) with one of our published jobs and gives a 0–100 score, matched and missing skills, and tips |
| Skill Gap Analysis | Lists the skills someone needs for a target role, and how to learn them |
| Certification Recommendations | Suggests real certifications for a target role, in a sensible order |
| AI Resume Builder | Writes CV headline, summary, bullet points and keywords from the person's own notes |

## How it works

The page sends the request to our own server (`app/api/ai/route.js`), which calls the
**Anthropic Claude API** with the model **Claude Haiku 5.5**, Anthropic's cheapest current model.
The API key stays on the server and is never sent to visitors' browsers.

## Cost and limits

- **Pay per use.** We pay Anthropic only for what is used. Each answer is capped in length
  (`MAX_TOKENS` in `lib/aiTools.js`), which keeps each request to a fraction of a cent.
- **Prepaid credit, auto-reload off.** In the Anthropic Console we buy credit up front and leave
  auto-reload switched off. When the credit runs out, the tools pause and show
  "The AI tools have reached their budget for now". **Nothing more is charged.** Add credit to switch them back on.
- **20 uses per person per day.** Each signed-in person can run 20 AI requests in any 24 hours
  (`DAILY_LIMIT` in `lib/aiTools.js`). After that they see a message asking them to try tomorrow.
- **Sign-in required.** Visitors who are not signed in cannot use the tools, so strangers cannot run up the bill.
- The **Overview** tab shows how many AI uses there were this week.

## Current status

The `ANTHROPIC_API_KEY` has **not been added yet**, so the tools currently show
**"The AI tools are switched off right now"**. To switch them on:

1. Create an account in the Anthropic Console, add prepaid credit, and make sure auto-reload is **off**.
2. Create an API key there. Copy it once; do not paste it anywhere else.
3. Add it in Vercel as `ANTHROPIC_API_KEY` (see [Setup and runbook](04-setup-runbook.md)).
4. Redeploy.
5. Sign in and try one tool to check it works.
