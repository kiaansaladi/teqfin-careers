"use client";

import Link from "next/link";
import { categories } from "../lib/data";

// The search inputs are controlled by the page, so resetting search there clears them too.
export default function Hero({ counts, q, loc, onQChange, onLocChange, onSearch, active, onCategory }) {
  function submit(e) {
    e.preventDefault();
    onSearch(q, loc);
  }

  return (
    <section className="hero" id="top">
      <div className="hero-inner">
        <div className="hero-copy">
          <h1>Find IT, cybersecurity and FinTech jobs in the UAE</h1>
          <p>Search roles from UAE and GCC employers by skill, certification, salary and visa sponsorship.</p>
          <Link className="hero-link" href="/?visa=1#jobs">
            Visa-sponsored jobs <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* Hidden on phones so the search sits right under the headline; the same tools are further down. */}
        <aside className="match-card" aria-labelledby="match-title">
          <h2 id="match-title">Check your fit for a job</h2>
          <p>Compare your profile with a role, see which skills are missing and which certifications would help.</p>
          <Link className="btn primary small" href="/ai-tools?tool=match">Check my fit</Link>
        </aside>
      </div>

      <form className="search" onSubmit={submit} role="search">
        <label className="field grow">
          <span className="sr">Job title or skill</span>
          <input
            type="text"
            value={q}
            onChange={(e) => onQChange(e.target.value)}
            placeholder="Job title or skill"
          />
        </label>
        <label className="field loc">
          <span className="sr">City</span>
          <input
            type="text"
            value={loc}
            onChange={(e) => onLocChange(e.target.value)}
            placeholder="City"
          />
        </label>
        <button className="btn primary" type="submit">Search</button>
      </form>

      <div className="cats" role="group" aria-label="Job categories">
        {categories.map((c) => (
          <button
            key={c.id}
            className={active === c.id ? "cat active" : "cat"}
            onClick={() => onCategory(c.id)}
            aria-pressed={active === c.id}
          >
            <span className="cat-label">{c.label}</span>
            <span className="cat-count">{counts[c.id]} {counts[c.id] === 1 ? "job" : "jobs"}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
