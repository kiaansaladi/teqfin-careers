import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { createClient } from "@supabase/supabase-js";
import { tools, DAILY_LIMIT, MODEL, MAX_TOKENS } from "../../../lib/aiTools";

export const runtime = "nodejs";
export const maxDuration = 60;

const json = (body, status = 200) => Response.json(body, { status });

export async function POST(req) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return json({ error: "The website is not connected to Supabase yet." }, 503);
  if (!process.env.ANTHROPIC_API_KEY) {
    return json({ error: "The AI tools are switched off right now. Please try again later." }, 503);
  }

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

  // 4. Ask Claude directly through the Anthropic API.
  //    The key (ANTHROPIC_API_KEY) lives only on the server and is never sent to the browser.
  const prompt = tool.prompt(input.cvPdf ? { ...input, cv: "(The candidate's CV is the attached PDF.)" } : input);
  const content = input.cvPdf
    ? [
        { type: "document", source: { type: "base64", media_type: "application/pdf", data: input.cvPdf.toString("base64") } },
        { type: "text", text: prompt },
      ]
    : prompt;
  try {
    const client = new Anthropic({ maxRetries: 1, timeout: 50_000 });
    const response = await client.messages.parse({
      model: MODEL,
      max_tokens: MAX_TOKENS, // hard cap on the answer length, which caps the cost of each request
      output_config: { effort: "low", format: zodOutputFormat(tool.schema) },
      messages: [{ role: "user", content }],
    });
    if (!response.parsed_output) {
      console.error("AI gave no usable answer. stop_reason:", response.stop_reason);
      return json({ error: "The AI could not answer that one. Please try again, or change your text a little." }, 502);
    }
    return json({ result: tool.finish ? tool.finish(response.parsed_output) : response.parsed_output });
  } catch (e) {
    console.error("AI request failed:", e?.status, e?.message || e);
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      return json({ error: "The AI tools are switched off right now. Please try again later." }, 503);
    }
    if (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message || "")) {
      // The prepaid credit has run out. Nothing more is charged; the tools pause until credit is added.
      return json({ error: "The AI tools have reached their budget for now. Please try again later." }, 503);
    }
    if (e instanceof Anthropic.RateLimitError) {
      return json({ error: "The AI is busy right now. Please try again in a minute." }, 503);
    }
    return json({ error: "The AI could not answer just now. Please try again in a minute." }, 502);
  }
}
