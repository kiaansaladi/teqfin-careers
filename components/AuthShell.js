"use client";

import Navbar from "./Navbar";
import { useAuth } from "../lib/auth";

// Page frame for the sign-in / sign-up / password pages.
export default function AuthShell({ title, children }) {
  const { configured } = useAuth();
  return (
    <>
      <Navbar />
      <main className="page">
        <section className="panel auth-card" aria-labelledby="auth-title">
          <h1 id="auth-title">{title}</h1>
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
    </>
  );
}
