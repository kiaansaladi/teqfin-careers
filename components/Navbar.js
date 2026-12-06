"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "../lib/auth";

const links = [
  { label: "Jobs", href: "/#jobs" },
  { label: "Companies", href: "/companies" },
  { label: "Certifications", href: "/certifications" },
  { label: "AI Career Tools", href: "/ai-tools" },
  { label: "Resources", href: "/resources" },
  { label: "UAE Visa Jobs", href: "/?visa=1#jobs" },
];

// "Sara Al Mansoori" -> "SA", "sara@example.com" -> "S"
function initialsOf(text = "") {
  const words = text.split("@")[0].split(/[\s._-]+/).filter(Boolean);
  return (words.slice(0, 2).map((w) => w[0]).join("") || "?").toUpperCase();
}

// Closes a menu when the person clicks elsewhere or presses Escape.
function useDismiss(open, setOpen, ref) {
  useEffect(() => {
    if (!open) return;
    function onDown(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen, ref]);
}

// The round avatar on the right, with My account and Sign out tucked inside it.
function UserMenu({ name, email, isStaff, signOut }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useDismiss(open, setOpen, ref);

  return (
    <div className="user-menu" ref={ref}>
      <button
        type="button"
        className="avatar-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        onClick={() => setOpen(!open)}
      >
        <span className="avatar" aria-hidden="true">{initialsOf(name)}</span>
        <svg className="chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-who">
            <strong>{name}</strong>
            {email && email !== name && <span>{email}</span>}
          </div>
          <Link role="menuitem" href="/account" onClick={() => setOpen(false)}>My account</Link>
          {isStaff && (
            <Link role="menuitem" href="/admin" onClick={() => setOpen(false)}>Team dashboard</Link>
          )}
          <button
            role="menuitem"
            type="button"
            className="menu-signout"
            onClick={() => {
              setOpen(false);
              signOut();
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { ready, user, profile, isStaff, signOut } = useAuth();
  const name = profile?.full_name || user?.email || "";
  const close = () => setOpen(false);

  // Close the mobile menu after moving to another page.
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href) => !href.startsWith("/#") && !href.startsWith("/?") && pathname.startsWith(href);

  return (
    <header className={open ? "nav is-open" : "nav"}>
      <div className="nav-inner">
        <Link href="/" className="brand" aria-label="TEQFIN Careers home">
          <span className="brand-mark" aria-hidden="true">T</span>
          <span className="brand-text">
            <span><strong>TEQFIN</strong> Careers</span>
            <small>IT · Cybersecurity · FinTech | UAE</small>
          </span>
        </Link>

        <nav className="nav-links" id="main-nav" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              onClick={close}
              className={isActive(l.href) ? "active" : undefined}
              aria-current={isActive(l.href) ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}

          {/* Account links inside the mobile menu */}
          {ready && (
            <div className="nav-mobile-account">
              {user ? (
                <>
                  <div className="menu-who">
                    <span className="avatar" aria-hidden="true">{initialsOf(name)}</span>
                    <span>
                      <strong>{profile?.full_name || "Signed in"}</strong>
                      <span>{user.email}</span>
                    </span>
                  </div>
                  {isStaff && <Link className="btn primary" href="/admin" onClick={close}>Team dashboard</Link>}
                  <Link className="btn ghost" href="/account" onClick={close}>My account</Link>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => {
                      close();
                      signOut();
                    }}
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link className="btn ghost" href="/signin" onClick={close}>Sign in</Link>
                  <Link className="btn primary" href="/signup" onClick={close}>Create account</Link>
                </>
              )}
            </div>
          )}
        </nav>

        <div className="nav-actions">
          {ready && (user ? (
            <>
              {isStaff && <Link className="btn primary small" href="/admin">Team dashboard</Link>}
              <UserMenu name={name} email={user.email} isStaff={isStaff} signOut={signOut} />
            </>
          ) : (
            <>
              <Link className="btn ghost small" href="/signin">Sign in</Link>
              <Link className="btn primary small" href="/signup">Create account</Link>
            </>
          ))}
        </div>

        <button
          type="button"
          className="menu-btn"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-controls="main-nav"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
  );
}
