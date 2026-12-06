"use client";

import { useState } from "react";

const links = [
  { label: "Jobs", href: "#jobs" },
  { label: "Companies", href: "#employers" },
  { label: "Certifications", href: "#assistant" },
  { label: "AI Career Tools", href: "#assistant" },
  { label: "Resources", href: "#footer" },
  { label: "UAE Visa Jobs", href: "#jobs" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="nav">
      <div className="nav-inner">
        <a href="#top" className="brand" aria-label="TEQFIN Careers home">
          <span className="brand-mark" aria-hidden="true">T</span>
          <span>
            <strong>TEQFIN</strong> Careers
            <small>IT · Cybersecurity · FinTech | UAE</small>
          </span>
        </a>

        <nav className={open ? "nav-links open" : "nav-links"} aria-label="Main">
          {links.map((l) => (
            <a key={l.label} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <div className="nav-actions-mobile">
            <a className="btn ghost" href="#seekers">Sign In</a>
            <a className="btn primary" href="#seekers">Create Account</a>
          </div>
        </nav>

        <div className="nav-actions">
          <a className="btn ghost small" href="#seekers">Sign In</a>
          <a className="btn primary small" href="#seekers">Create Account</a>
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
