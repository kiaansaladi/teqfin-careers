"use client";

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
          <span className="pill">UAE&apos;s tech career platform</span>
          <h1>
            Find IT, Cybersecurity &amp; FinTech Jobs in <span className="accent">UAE</span>
          </h1>
          <p>
            AI-powered job matching, skill assessment and career growth for tech
            professionals in the UAE and GCC.
          </p>
          <div className="hero-cta">
            <a className="btn primary" href="#jobs">Find Jobs</a>
            <a className="btn outline" href="/?visa=1#jobs">UAE Visa Jobs</a>
          </div>
        </div>

        <aside className="match-card" aria-label="AI Job Match">
          <h2><span className="ai-badge">AI</span> AI Job Match</h2>
          <ul>
            <li>Match your profile with top UAE jobs</li>
            <li>Get skill gap analysis</li>
            <li>Receive certification suggestions</li>
          </ul>
          <a className="btn primary small" href="/ai-tools?tool=match">Try AI Job Match</a>
        </aside>
      </div>

      <form className="search" onSubmit={submit} role="search">
        <label className="field grow">
          <span className="sr">Job title, skills or keywords</span>
          <input
            type="text"
            value={q}
            onChange={(e) => onQChange(e.target.value)}
            placeholder="Job title, skills or keywords (e.g., SOC Analyst, FinTech Developer)"
          />
        </label>
        <label className="field loc">
          <span className="sr">Location</span>
          <input
            type="text"
            value={loc}
            onChange={(e) => onLocChange(e.target.value)}
            placeholder="City (e.g., Dubai)"
          />
        </label>
        <button className="btn primary" type="submit">Search Jobs</button>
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
