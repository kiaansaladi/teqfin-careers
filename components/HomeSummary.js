"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

function isoDay(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

// The "what needs me today" strip at the top of the Team dashboard.
// Each number is a shortcut to the tab where the work is.
export default function HomeSummary({ me, name, onGo, refreshKey }) {
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const now = new Date();
    const today = isoDay(now);
    const inAWeek = isoDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 6));
    const head = { count: "exact", head: true };

    Promise.all([
      supabase.from("team_tasks").select("id", head).eq("assigned_to", me).neq("status", "done").gte("due_date", today).lte("due_date", inAWeek),
      supabase.from("team_tasks").select("id", head).eq("assigned_to", me).neq("status", "done").lt("due_date", today),
      supabase.from("outreach_companies").select("id", head).eq("owner", me).lte("next_follow_up", today).not("status", "in", "(partner,not_interested)"),
      supabase.from("applications").select("id", head).eq("status", "submitted"),
    ]).then(([dueWeek, overdue, followUps, newApps]) => {
      if (cancelled) return;
      // A number we could not load shows as "–" rather than a wrong 0.
      const n = (r) => (r.error ? null : r.count ?? 0);
      setCounts({ dueWeek: n(dueWeek), overdue: n(overdue), followUps: n(followUps), newApps: n(newApps) });
    });
    return () => {
      cancelled = true;
    };
  }, [me, refreshKey]);

  const first = (name || "").trim().split(/\s+/)[0];
  const items = counts && [
    { key: "dueWeek", label: "Tasks due this week", note: "assigned to you", tab: "tasks" },
    { key: "overdue", label: "Overdue tasks", note: "past their due date", tab: "tasks", alert: true },
    { key: "followUps", label: "Follow-ups due", note: "today or earlier", tab: "outreach", alert: true },
    { key: "newApps", label: "New applications", note: "waiting for review", tab: "applications" },
  ];
  const allClear = counts && counts.dueWeek === 0 && counts.overdue === 0 && counts.followUps === 0;

  return (
    <section className="home-summary" aria-label="Your summary">
      <p className="home-hello">
        {greeting()}{first ? `, ${first}` : ""}.{" "}
        {counts && (allClear ? <span className="muted">Nothing urgent on your plate right now.</span> : <span className="muted">Here’s what needs you.</span>)}
      </p>
      <div className="home-cards">
        {!items
          ? [0, 1, 2, 3].map((i) => <div key={i} className="home-card loading" aria-hidden="true" />)
          : items.map((it) => {
              const v = counts[it.key];
              const hot = it.alert && v > 0;
              return (
                <button key={it.key} className={"home-card" + (hot ? " hot" : "")} onClick={() => onGo(it.tab)}>
                  <strong>{v ?? "–"}</strong>
                  <span className="home-card-label">{it.label}</span>
                  <span className="home-card-note">{it.note}</span>
                </button>
              );
            })}
      </div>
    </section>
  );
}
