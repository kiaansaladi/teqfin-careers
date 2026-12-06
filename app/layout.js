import "./globals.css";
import { AuthProvider } from "../lib/auth";

// The site's public address, used to make full links in share previews.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const title = "TEQFIN Careers | IT, Cybersecurity & FinTech Jobs in UAE";
const description =
  "AI-powered job matching, skill assessment and career growth for tech professionals in the UAE and GCC.";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  openGraph: { type: "website", siteName: "TEQFIN Careers", title, description, url: "/" },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
