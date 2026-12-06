"use client";

import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import JobList from "../components/JobList";
import Assistant from "../components/Assistant";
import Audience from "../components/Audience";
import Footer from "../components/Footer";
import { jobs as sampleJobs, categories } from "../lib/data";
import { supabase } from "../lib/supabase";

function timeAgo(iso) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default function Home() {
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
    supabase
      .from("jobs")
      .select("id, title, company, location, type, salary, category, skills, description, created_at")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          console.error("Could not load jobs:", error.message);
          setSource("error");
          return;
        }
        setJobs(data.map((j) => ({ ...j, skills: j.skills || [], posted: timeAgo(j.created_at) })));
        setSource("database");
      });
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
      if (category !== "all" && j.category !== category) return false;
      if (l && !j.location.toLowerCase().includes(l)) return false;
      if (q) {
        const hay = `${j.title} ${j.company} ${j.skills.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, category, query, location]);

  function reset() {
    setCategory("all");
    setQuery("");
    setLocation("");
    setDraftQuery("");
    setDraftLocation("");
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
          <JobList jobs={visible} total={jobs.length} onReset={reset} source={source} />
          <Assistant />
          <Audience />
        </div>
      </main>
      <Footer />
    </>
  );
}
