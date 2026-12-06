"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import JobList from "../components/JobList";
import Assistant from "../components/Assistant";
import Audience from "../components/Audience";
import Footer from "../components/Footer";
import { jobs as sampleJobs, categories } from "../lib/data";
import { supabase } from "../lib/supabase";
import { salaryMatches } from "../lib/filters";

function timeAgo(iso) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

function HomeContent() {
  const router = useRouter();
  const params = useSearchParams();
  // Filters that can come from a link, e.g. /?visa=1 or /?company=Example%20Cyber%20Labs
  const visaOnly = params.get("visa") === "1";
  const company = params.get("company") || "";
  // Job filters, also kept in the link so a filtered list can be shared:
  // /?cert=CISSP&level=senior&mode=remote&smin=20000&smax=40000
  const filters = {
    cert: params.get("cert") || "",
    level: params.get("level") || "",
    mode: params.get("mode") || "",
    smin: Number(params.get("smin")) || 0,
    smax: Number(params.get("smax")) || 0,
  };

  const [jobs, setJobs] = useState(sampleJobs);
  const [source, setSource] = useState("sample"); // sample | database | error
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  // What is typed in the search boxes; applied to query/location on submit.
  const [draftQuery, setDraftQuery] = useState("");
  const [draftLocation, setDraftLocation] = useState("");

  useEffect(() => {
    if (!supabase) return; // keys missing: keep sample data
    const base = "id, title, company, location, type, salary, category, skills, description, created_at";
    const load = (cols) =>
      supabase.from("jobs").select(cols).eq("status", "published").order("created_at", { ascending: false });
    (async () => {
      // Newer optional columns: featured (12_featured_jobs.sql) and the job filters (06_job_filters.sql).
      const FILTER_COLS = "certifications, salary_min, salary_max, seniority, work_mode";
      let { data, error } = await load(`${base}, visa_sponsored, apply_url, featured, ${FILTER_COLS}`);
      if (error?.code === "42703") ({ data, error } = await load(`${base}, visa_sponsored, apply_url, ${FILTER_COLS}`));
      if (error?.code === "42703") ({ data, error } = await load(`${base}, visa_sponsored, apply_url, featured`));
      if (error?.code === "42703") ({ data, error } = await load(`${base}, visa_sponsored, apply_url`));
      if (error?.code === "42703") ({ data, error } = await load(base));
      if (error) {
        console.error("Could not load jobs:", error.message);
        setSource("error");
        return;
      }
      setJobs(
        data.map((j) => ({ ...j, skills: j.skills || [], certifications: j.certifications || [], posted: timeAgo(j.created_at) }))
      );
      setSource("database");
    })();
  }, []);

  const counts = useMemo(() => {
    const c = {};
    categories.forEach((cat) => {
      c[cat.id] = cat.id === "all" ? jobs.length : jobs.filter((j) => j.category === cat.id).length;
    });
    return c;
  }, [jobs]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const l = location.trim().toLowerCase();
    return jobs.filter((j) => {
      if (visaOnly && !j.visa_sponsored) return false;
      if (company && j.company !== company) return false;
      if (filters.cert && !(j.certifications || []).includes(filters.cert)) return false;
      if (filters.level && j.seniority !== filters.level) return false;
      if (filters.mode && j.work_mode !== filters.mode) return false;
      if (!salaryMatches(j, filters.smin, filters.smax)) return false;
      if (category !== "all" && j.category !== category) return false;
      if (l && !j.location.toLowerCase().includes(l)) return false;
      if (q) {
        const hay = `${j.title} ${j.company} ${j.skills.join(" ")} ${(j.certifications || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, category, query, location, visaOnly, company, filters.cert, filters.level, filters.mode, filters.smin, filters.smax]);

  const anyLinkFilter = visaOnly || company || filters.cert || filters.level || filters.mode || filters.smin || filters.smax;

  // Big cards on top: the jobs the team marked as Featured (up to 6), or else the 3 newest.
  // Only shown while nobody is searching or filtering, so results stay easy to read.
  const picked = useMemo(() => jobs.filter((j) => j.featured).slice(0, 6), [jobs]);
  const browsing = visible.length === jobs.length && category === "all" && !query && !location && !anyLinkFilter;
  const featured = !browsing || jobs.length < 6 ? [] : picked.length ? picked : jobs.slice(0, 3);

  function reset() {
    setCategory("all");
    setQuery("");
    setLocation("");
    setDraftQuery("");
    setDraftLocation("");
    if (anyLinkFilter) router.replace("/#jobs", { scroll: false });
  }

  function setLinkFilter(name, value) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    const qs = next.toString();
    router.replace(`/${qs ? `?${qs}` : ""}#jobs`, { scroll: false });
  }

  return (
    <>
      <Navbar />
      <main>
        <Hero
          counts={counts}
          active={category}
          onCategory={setCategory}
          q={draftQuery}
          loc={draftLocation}
          onQChange={setDraftQuery}
          onLocChange={setDraftLocation}
          onSearch={(q, l) => {
            setQuery(q);
            setLocation(l);
            document.getElementById("jobs")?.scrollIntoView({ behavior: "smooth" });
          }}
        />
        <div className="grid">
          <JobList
            jobs={visible}
            total={jobs.length}
            onReset={reset}
            source={source}
            visaOnly={visaOnly}
            onVisaOnly={(on) => setLinkFilter("visa", on ? "1" : "")}
            company={company}
            onClearCompany={() => setLinkFilter("company", "")}
            featured={featured}
            featuredIsPicked={picked.length > 0}
            filters={filters}
            onFilter={(name, value) => setLinkFilter(name, value ? String(value) : "")}
            onClearFilters={() => {
              const next = new URLSearchParams(params.toString());
              ["cert", "level", "mode", "smin", "smax"].forEach((k) => next.delete(k));
              const qs = next.toString();
              router.replace(`/${qs ? `?${qs}` : ""}#jobs`, { scroll: false });
            }}
            alertFilters={{ ...filters, category, q: query, location, visa: visaOnly }}
          />
          <Assistant />
          <Audience />
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function Home() {
  return (
    <Suspense>
      <HomeContent />
    </Suspense>
  );
}
