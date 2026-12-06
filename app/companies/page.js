"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { supabase } from "../../lib/supabase";
import { jobs as sampleJobs, categories, logoStyle, initials } from "../../lib/data";

const catLabel = Object.fromEntries(categories.map((c) => [c.id, c.label]));

export default function Companies() {
  const [jobs, setJobs] = useState(supabase ? null : sampleJobs);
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
  }, []);

  const companies = useMemo(() => {
    const map = new Map();
    (jobs || []).forEach((j) => {
      const c = map.get(j.company) || { name: j.company, count: 0, locations: new Set(), cats: new Set() };
      c.count += 1;
      c.locations.add(j.location);
      c.cats.add(j.category);
      map.set(j.company, c);
    });
    const f = filter.trim().toLowerCase();
    return [...map.values()]
      .filter((c) => !f || c.name.toLowerCase().includes(f))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [jobs, filter]);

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
        {!jobs ? (
          <p className="muted">Loading…</p>
        ) : companies.length === 0 ? (
          <p className="notice">No companies found.</p>
        ) : (
          <ul className="card-grid">
            {companies.map((c) => (
              <li key={c.name}>
                <Link className="panel company-card" href={`/?company=${encodeURIComponent(c.name)}#jobs`}>
                  <div className="job-icon" aria-hidden="true" style={logoStyle(c.name)}>{initials(c.name)}</div>
                  <div>
                    <h2>{c.name}</h2>
                    <p className="muted">{[...c.locations].join(", ")}</p>
                    <p className="tags">{[...c.cats].map((x) => <span key={x}>{catLabel[x] || x}</span>)}</p>
                    <p className="open-roles">{c.count} open {c.count === 1 ? "job" : "jobs"} →</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
