"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "../lib/auth";

const links = [
  { label: "Jobs", href: "/#jobs" },
  { label: "Companies", href: "/companies" },
  { label: "Certifications", href: "/certifications" },
  { label: "AI Career Tools", href: "/#assistant" },
  { label: "Resources", href: "/resources" },
  { label: "UAE Visa Jobs", href: "/?visa=1#jobs" },
];

function Actions({ mobile, onNavigate }) {
  const { ready, user, profile, isTeam, signOut } = useAuth();
  const size = mobile ? "" : " small";

  if (!ready) return null;

  if (!user) {
    return (
      <>
        <Link className={"btn ghost" + size} href="/signin" onClick={onNavigate}>Sign In</Link>
        <Link className={"btn primary" + size} href="/signup" onClick={onNavigate}>Create Account</Link>
      </>
    );
  }

  const name = profile?.full_name || user.email;
  return (
    <>
      {isTeam && (
        <Link className={"btn primary" + size} href="/admin" onClick={onNavigate}>Team dashboard</Link>
      )}
      <Link className={"btn ghost" + size} href="/account" title={`Signed in as ${name}`} onClick={onNavigate}>My account</Link>
      <button
        className={"btn ghost" + size}
        onClick={() => {
          onNavigate?.();
          signOut();
        }}
      >
        Sign Out
      </button>
    </>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link href="/" className="brand" aria-label="TEQFIN Careers home">
          <span className="brand-mark" aria-hidden="true">T</span>
          <span>
            <strong>TEQFIN</strong> Careers
            <small>IT · Cybersecurity · FinTech | UAE</small>
          </span>
        </Link>

        <nav className={open ? "nav-links open" : "nav-links"} aria-label="Main">
          {links.map((l) => (
            <Link key={l.label} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <div className="nav-actions-mobile">
            <Actions mobile onNavigate={() => setOpen(false)} />
          </div>
        </nav>

        <div className="nav-actions">
          <Actions />
        </div>

        <button
          className="menu-btn"
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
  );
}
