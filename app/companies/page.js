"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { supabase } from "../../lib/supabase";
import { jobs as sampleJobs, categories, logoStyle, initials } from "../../lib/data";
import { industryLabels } from "../../lib/employers";

const catLabel = Object.fromEntries(categories.map((c) => [c.id, c.label]));
const key = (name) => (name || "").trim().toLowerCase();

export default function Companies() {
  const [jobs, setJobs] = useState(supabase ? null : sampleJobs);
  // null = not loaded yet; false = the companies table is not set up yet (list is built from jobs only).
  const [profiles, setProfiles] = useState(supabase ? null : false);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (!supabase) return;
    supabase
      .from("jobs")
      .select("company, location, category")
      .eq("status", "published")
      .then(({ data, error }) => {
        if (error) console.error("Could not load companies:", error.message);
        setJobs(data || []);
      });
    supabase
      .from("employers")
      .select("name, about, industry, locations, website")
      .eq("status", "published")
      .then(({ data, error }) => {
        if (error) console.error("Could not load company profiles:", error.message);
        setProfiles(error ? false : data || []);
      });
  }, []);

  const companies = useMemo(() => {
    if (!jobs || profiles === null) return null;
    const map = new Map();
    const entry = (name) => {
      if (!map.has(key(name))) map.set(key(name), { name: name.trim(), count: 0, locations: new Set(), cats: new Set() });
      return map.get(key(name));
    };
    // Companies added by the team (hidden ones are not sent to visitors).
    if (profiles) profiles.forEach((p) => Object.assign(entry(p.name), { profile: p }));
    jobs.forEach((j) => {
      if (!j.company) return;
      // With the companies list switched on, only companies the team has published are shown.
      if (profiles && !map.has(key(j.company))) return;
      const c = entry(j.company);
      c.count += 1;
      c.jobName ||= j.company; // the exact spelling used on the jobs, for the "see its jobs" link
      if (j.location) c.locations.add(j.location);
      if (j.category) c.cats.add(j.category);
    });
    const f = filter.trim().toLowerCase();
    return [...map.values()]
      .filter((c) => !f || c.name.toLowerCase().includes(f))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [jobs, profiles, filter]);

  return (
    <>
      <Navbar />
      <main className="page wide">
        <h1 className="page-title">Companies hiring now</h1>
        <p className="muted lead">Tech employers with open roles on TEQFIN Careers. Click a company to see its jobs.</p>
        <label className="form search-people">
          <span className="sr">Search companies</span>
          <input placeholder="Search companies" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </label>
        {!companies ? (
          <p className="muted">Loading…</p>
        ) : companies.length === 0 ? (
          <p className="notice">No companies found.</p>
        ) : (
          <ul className="card-grid">
            {companies.map((c) => {
              const p = c.profile || {};
              const where = p.locations || [...c.locations].join(", ");
              const body = (
                <>
                  <div className="job-icon" aria-hidden="true" style={logoStyle(c.name)}>{initials(c.name)}</div>
                  <div>
                    <h2>{c.name}</h2>
                    {where && <p className="muted">{where}</p>}
                    {p.about && <p className="company-about">{p.about}</p>}
                    <p className="tags">
                      {p.industry && <span>{industryLabels[p.industry]}</span>}
                      {[...c.cats].map((x) => <span key={x}>{catLabel[x] || x}</span>)}
                    </p>
                    {c.count > 0 ? (
                      <p className="open-roles">{c.count} open {c.count === 1 ? "job" : "jobs"} →</p>
                    ) : (
                      <p className="muted company-nojobs">No open jobs right now</p>
                    )}
                  </div>
                </>
              );
              return (
                <li key={c.name}>
                  {c.count > 0 ? (
                    <Link className="panel company-card" href={`/?company=${encodeURIComponent(c.jobName)}#jobs`}>{body}</Link>
                  ) : p.website ? (
                    <a className="panel company-card" href={p.website} target="_blank" rel="noopener noreferrer">{body}</a>
                  ) : (
                    <div className="panel company-card">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
