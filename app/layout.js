import "./globals.css";
import { AuthProvider } from "../lib/auth";

export const metadata = {
  title: "TEQFIN Careers | IT, Cybersecurity & FinTech Jobs in UAE",
  description:
    "AI-powered job matching, skill assessment and career growth for tech professionals in the UAE and GCC.",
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
