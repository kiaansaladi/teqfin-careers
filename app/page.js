"use client";

import { useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import JobList from "../components/JobList";
import Assistant from "../components/Assistant";
import Audience from "../components/Audience";
import Footer from "../components/Footer";
import { jobs, categories } from "../lib/data";

export default function Home() {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");

  const counts = useMemo(() => {
    const c = {};
    categories.forEach((cat) => {
      c[cat.id] = cat.id === "all" ? jobs.length : jobs.filter((j) => j.category === cat.id).length;
    });
    return c;
  }, []);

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
  }, [category, query, location]);

  function reset() {
    setCategory("all");
    setQuery("");
    setLocation("");
  }

  return (
    <>
      <Navbar />
      <main>
        <Hero
          counts={counts}
          active={category}
          onCategory={setCategory}
          onSearch={(q, l) => {
            setQuery(q);
            setLocation(l);
            document.getElementById("jobs")?.scrollIntoView({ behavior: "smooth" });
          }}
        />
        <div className="grid">
          <JobList jobs={visible} total={jobs.length} onReset={reset} />
          <Assistant />
          <Audience />
        </div>
      </main>
      <Footer />
    </>
  );
}
