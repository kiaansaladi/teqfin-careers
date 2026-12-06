import { generateText, Output } from "ai";
import { createClient } from "@supabase/supabase-js";
import { tools, DAILY_LIMIT, MODEL } from "../../../lib/aiTools";

export const runtime = "nodejs";
export const maxDuration = 60;

const json = (body, status = 200) => Response.json(body, { status });

export async function POST(req) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return json({ error: "The website is not connected to Supabase yet." }, 503);

  // 1. Only signed-in people can use the AI tools.
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Please sign in to use the AI tools." }, 401);
  const supabase = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData?.user) return json({ error: "Please sign in again." }, 401);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const tool = tools[body?.tool];
  if (!tool) return json({ error: "Unknown tool." }, 400);

  // 2. Daily limit per person, to keep AI costs small.
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count, error: countError } = await supabase
    .from("ai_requests")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  if (countError) {
    console.error("AI usage check failed:", countError.message);
    return json({ error: "AI tools are being set up. Please try again later." }, 503);
  }
  if (count >= DAILY_LIMIT) {
    return json({ error: `You have used the AI tools ${DAILY_LIMIT} times today. Please try again tomorrow.` }, 429);
  }

  // 3. Gather the inputs.
  const input = { ...body };
  if (body.tool === "match") {
    if (body.cvFile) {
      // A PDF sent as base64: check it really is a PDF and not too big (about 3 MB).
      const b64 = String(body.cvFile);
      if (b64.length > 4_000_000) return json({ error: "That PDF is too big. Please use a file under 3 MB." }, 400);
      const bytes = Buffer.from(b64, "base64");
      if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") return json({ error: "Please upload a PDF file." }, 400);
      input.cvPdf = bytes;
    } else if (!body.cv || String(body.cv).trim().length < 40) {
      return json({ error: "Please paste your CV or drop in a PDF." }, 400);
    }
    const { data: job } = await supabase
      .from("jobs")
      .select("title, company, location, category, skills, description, status")
      .eq("id", Number(body.jobId))
      .eq("status", "published")
      .maybeSingle();
    if (!job) return json({ error: "Please choose a job." }, 400);
    input.job = job;
  } else if (!String(body.role || "").trim()) {
    return json({ error: "Please fill in the target role." }, 400);
  }

  await supabase.from("ai_requests").insert({ tool: body.tool });

  // 4. Ask the AI (through Vercel AI Gateway; on Vercel no extra key is needed).
  try {
    const { output } = await generateText({
      model: MODEL,
      output: Output.object({ schema: tool.schema }),
      ...(input.cvPdf
        ? {
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: tool.prompt({ ...input, cv: "(The candidate's CV is the attached PDF.)" }) },
                  { type: "file", data: input.cvPdf, mediaType: "application/pdf" },
                ],
              },
            ],
          }
        : { prompt: tool.prompt(input) }),
      maxOutputTokens: 1500,
    });
    return json({ result: output });
  } catch (e) {
    console.error("AI request failed:", e?.message || e);
    return json({ error: "The AI could not answer just now. Please try again in a minute." }, 502);
  }
}
