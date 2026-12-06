"use client";

import { useMemo, useState } from "react";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function iso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Month calendar of tasks by due date. Tasks without a due date are listed underneath.
export default function TaskCalendar({ tasks, today, nameOf, onOpen }) {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const byDay = useMemo(() => {
    const m = {};
    tasks.forEach((t) => t.due_date && (m[t.due_date] ||= []).push(t));
    return m;
  }, [tasks]);
  const undated = tasks.filter((t) => !t.due_date);

  // 6 weeks starting on the Monday on or before the 1st of the month.
  const first = new Date(month);
  first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
  const cells = Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
  const lastRowNeeded = cells.slice(35).some((d) => d.getMonth() === month.getMonth());
  const shownCells = lastRowNeeded ? cells : cells.slice(0, 35);

  const shift = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  return (
    <div className="task-calendar">
      <div className="week-picker">
        <button className="btn ghost small" onClick={() => shift(-1)} aria-label="Previous month">←</button>
        <strong>{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</strong>
        <button className="btn ghost small" onClick={() => shift(1)} aria-label="Next month">→</button>
        <button className="btn ghost small" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Today</button>
      </div>
      <div className="cal-grid" role="grid" aria-label="Tasks by due date">
        {WEEKDAYS.map((d) => <div key={d} className="cal-head" role="columnheader">{d}</div>)}
        {shownCells.map((d) => {
          const key = iso(d);
          const list = byDay[key] || [];
          const outside = d.getMonth() !== month.getMonth();
          return (
            <div key={key} role="gridcell" className={"cal-day" + (outside ? " outside" : "") + (key === today ? " today" : "")}>
              <span className="cal-date">{d.getDate()}</span>
              {list.map((t) => {
                const overdue = t.status !== "done" && key < today;
                return (
                  <button
                    key={t.id}
                    className={"cal-task st-" + t.status + (overdue ? " overdue" : "") + (t.priority === "high" ? " high" : "")}
                    title={`${t.title} · ${nameOf(t.assigned_to)}`}
                    onClick={() => onOpen(t)}
                  >
                    {t.status === "done" ? "✓ " : ""}{t.title}
                    <span className="cal-who">{nameOf(t.assigned_to)}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      {undated.length > 0 && (
        <p className="muted small-text">
          No due date: {undated.map((t, i) => (
            <span key={t.id}>{i > 0 && ", "}<button className="link" onClick={() => onOpen(t)}>{t.title}</button></span>
          ))}
        </p>
      )}
    </div>
  );
}
