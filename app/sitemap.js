import { headers } from "next/headers";
import { jobPath, listPublishedJobs } from "../lib/jobs";

// /sitemap.xml: tells Google about every open job page.
export const dynamic = "force-dynamic";

export default async function sitemap() {
  let base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (!base) {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
    base = `${h.get("x-forwarded-proto") || "https"}://${host}`;
  }
  const jobs = await listPublishedJobs();
  const pages = ["", "/companies", "/certifications", "/resources", "/ai-tools"].map((p) => ({
    url: base + p,
    changeFrequency: "daily",
  }));
  return [
    ...pages,
    ...jobs.map((j) => ({
      url: base + jobPath(j),
      lastModified: j.created_at ? new Date(j.created_at) : undefined,
      changeFrequency: "weekly",
    })),
  ];
}
