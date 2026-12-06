import { headers } from "next/headers";

// /robots.txt: lets search engines in, keeps them out of private pages, and points to the sitemap.
export default async function robots() {
  let base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (!base) {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
    base = `${h.get("x-forwarded-proto") || "https"}://${host}`;
  }
  // Vercel preview links should never show up in Google.
  const isPreview = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production";
  return {
    rules: isPreview
      ? { userAgent: "*", disallow: "/" }
      : { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/apply", "/api/"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
