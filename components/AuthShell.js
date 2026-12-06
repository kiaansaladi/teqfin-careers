"use client";

import Navbar from "./Navbar";
import Footer from "./Footer";
import { useAuth } from "../lib/auth";

// Page frame for the sign-in / sign-up / password pages.
export default function AuthShell({ title, subtitle, children }) {
  const { configured } = useAuth();
  return (
    <>
      <Navbar />
      <main className="auth-page">
        <section className="panel auth-card" aria-labelledby="auth-title">
          <span className="brand-mark auth-mark" aria-hidden="true">T</span>
          <h1 id="auth-title">{title}</h1>
          {subtitle && <p className="auth-sub">{subtitle}</p>}
          {configured ? (
            children
          ) : (
            <p className="notice">
              Accounts are not switched on yet: the website is not connected to Supabase.
              Add the Supabase keys in Vercel to turn this on.
            </p>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
