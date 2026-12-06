/** @type {import('next').NextConfig} */

// Browser security headers for every page (see the pre-launch audit).
const isDev = process.env.NODE_ENV !== "production";
const isPreview = process.env.VERCEL_ENV === "preview";
// Vercel's comment toolbar on preview links loads from vercel.live.
const toolbar = isPreview ? " https://vercel.live" : "";

const csp = [
  "default-src 'self'",
  // Next.js adds small inline scripts to each page; 'unsafe-eval' is only needed by the dev server.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${toolbar}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  // The database (Supabase) is called straight from the browser.
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co${toolbar}${isPreview ? " wss://ws-us3.pusher.com" : ""}`,
  `frame-src 'self'${toolbar}`,
  "frame-ancestors 'none'", // nobody can show the site inside their own page
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

module.exports = nextConfig;
