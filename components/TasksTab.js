"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import TaskCalendar from "./TaskCalendar";
import "../app/calendar.css";

export const taskStatuses = [
  ["todo", "To do"],
  ["in_progress", "In progress"],
  ["done", "Done"],
];
const statusLabel = Object.fromEntries(taskStatuses);
const priorityLabel = { low: "Low", normal: "Normal", high: "High" };

const emptyTask = { title: "", details: "", assigned_to: "", due_date: "", priority: "normal", status: "todo" };

// Database not updated yet (supabase/08_team_tasks.sql not run).
const isMissingTable = (error) => ["42P01", "PGRST205", "PGRST202", "42883"].includes(error?.code);
const SQL_HINT = "The task board isn't switched on in the database yet. Ask an admin to run supabase/08_team_tasks.sql.";

function personName(p) {
  return p ? p.full_name || p.email : "Unassigned";
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDue(due) {
  if (!due) return "";
  const [y, m, d] = due.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function TaskForm({ initial, team, me, isAdmin, onSaved, onCancel }) {
  const [task, setTask] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setTask({ ...task, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const row = {
      title: task.title.trim(),
      details: task.details.trim() || null,
      due_date: task.due_date || null,
      priority: task.priority,
      status: task.status,
    };
    // Only admins choose who does a task. Staff add tasks for themselves and can't move them to someone else.
    if (isAdmin) row.assigned_to = task.assigned_to || null;
    else if (!task.id) row.assigned_to = me;
    const query = task.id
      ? supabase.from("team_tasks").update(row).eq("id", task.id)
      : supabase.from("team_tasks").insert(row);
    const { error } = await query;
    setBusy(false);
    if (isMissingTable(error)) setError(SQL_HINT);
    else if (error) setError(error.message);
    else onSaved(task.id ? "Task updated." : "Task added.");
  }

  return (
    <form className="form job-form" onSubmit={submit}>
      <h2>{task.id ? "Edit task" : "New task"}</h2>
      <label>
        What needs doing
        <input required maxLength={200} placeholder="e.g. Hire 2 interns in India" value={task.title} onChange={set("title")} />
      </label>
      <label><span>Details <span className="muted">(optional: steps, links, who to contact)</span></span>
        <textarea rows={4} maxLength={4000} value={task.details} onChange={set("details")} />
      </label>
      <div className="form-row">
        <label>
          Assigned to
          {isAdmin ? (
            <select value={task.assigned_to} onChange={set("assigned_to")}>
              <option value="">Nobody yet</option>
              {team.map((p) => <option key={p.id} value={p.id}>{personName(p)}</option>)}
            </select>
          ) : (
            <>
              <input readOnly value={task.id ? personName(team.find((p) => p.id === task.assigned_to)) : "You"} />
              <span className="muted small-text">Only admins can assign tasks to other people.</span>
            </>
          )}
        </label>
        <label>
          Due date
          <input type="date" value={task.due_date} onChange={set("due_date")} />
        </label>
      </div>
      <div className="form-row">
        <label>
          Priority
          <select value={task.priority} onChange={set("priority")}>
            {Object.entries(priorityLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label>
          Status
          <select value={task.status} onChange={set("status")}>
            {taskStatuses.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save task"}</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function NoteEditor({ task, onSaved }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(task.update_note || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) {
    return (
      <button className="link" onClick={() => setOpen(true)}>
        {task.update_note ? "Edit update" : "Add update"}
      </button>
    );
  }

  async function save() {
    setBusy(true);
    setError("");
    const { error } = await supabase.from("team_tasks").update({ update_note: note.trim() || null }).eq("id", task.id);
    setBusy(false);
    if (error) setError(error.message);
    else {
      setOpen(false);
      onSaved();
    }
  }

  return (
    <div className="task-note-edit">
      <textarea rows={2} maxLength={2000} autoFocus placeholder="e.g. Called 3 firms, 1 interested" value={note} onChange={(e) => setNote(e.target.value)} />
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row-actions">
        <button className="btn primary small" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
        <button className="btn ghost small" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}

export default function TasksTab({ me, isAdmin }) {
  const [tasks, setTasks] = useState(null);
  const [team, setTeam] = useState([]);
  const [view, setView] = useState("mine");
  const [showDone, setShowDone] = useState(false);
  const [mode, setMode] = useState("list"); // "list" or "calendar"
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [t, m] = await Promise.all([
      supabase
        .from("team_tasks")
        .select("id, title, details, assigned_to, created_by, due_date, priority, status, update_note, updated_at, completed_at")
        .order("due_date", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true }),
      supabase.rpc("team_members"),
    ]);
    const err = t.error || m.error;
    if (isMissingTable(err)) setError(SQL_HINT);
    else if (err) setError(err.message);
    else setError("");
    setTasks(t.data || []);
    setTeam(m.data || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byId = useMemo(() => Object.fromEntries(team.map((p) => [p.id, p])), [team]);

  const mine = (tasks || []).filter((t) => t.assigned_to === me);
  const openMine = mine.filter((t) => t.status !== "done").length;
  const shown = (tasks || [])
    .filter((t) => (view === "mine" ? t.assigned_to === me : view === "all" ? true : t.assigned_to === view))
    .filter((t) => showDone || t.status !== "done");

  async function setStatus(t, status) {
    setError("");
    setMessage("");
    const { error } = await supabase.from("team_tasks").update({ status }).eq("id", t.id);
    if (error) setError(error.message);
    else {
      if (status === "done") setMessage(`Nice one: "${t.title}" is done.`);
      load();
    }
  }

  async function remove(t) {
    if (!window.confirm(`Delete the task "${t.title}"? This cannot be undone.`)) return;
    setError("");
    const { error } = await supabase.from("team_tasks").delete().eq("id", t.id);
    if (error) setError(error.message);
    else {
      setMessage(`Task "${t.title}" deleted.`);
      load();
    }
  }

  if (editing) {
    return (
      <TaskForm
        initial={editing}
        team={team}
        me={me}
        isAdmin={isAdmin}
        onCancel={() => setEditing(null)}
        onSaved={(msg) => {
          setEditing(null);
          setMessage(msg);
          load();
        }}
      />
    );
  }

  const now = today();

  return (
    <>
      <div className="panel-head">
        <h2>Team tasks {tasks && <span className="muted">({openMine} open for you)</span>}</h2>
        <button
          className="btn primary small"
          onClick={() => {
            setMessage("");
            setEditing({ ...emptyTask, assigned_to: isAdmin ? "" : me });
          }}
        >
          + Add task
        </button>
      </div>

      <div className="task-filters">
        <label>
          <span className="sr">Show tasks for</span>
          <select value={view} onChange={(e) => setView(e.target.value)}>
            <option value="mine">My tasks</option>
            <option value="all">Everyone's tasks</option>
            {team.filter((p) => p.id !== me).map((p) => <option key={p.id} value={p.id}>{personName(p)}</option>)}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show finished tasks
        </label>
        <div className="segmented" role="group" aria-label="Layout">
          <button className={mode === "list" ? "on" : ""} aria-pressed={mode === "list"} onClick={() => setMode("list")}>List</button>
          <button className={mode === "calendar" ? "on" : ""} aria-pressed={mode === "calendar"} onClick={() => setMode("calendar")}>Calendar</button>
        </div>
      </div>

      {message && <p className="success" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {!tasks ? (
        <p className="muted">Loading tasks…</p>
      ) : mode === "calendar" ? (
        <TaskCalendar
          tasks={shown}
          today={now}
          nameOf={(id) => personName(byId[id])}
          onOpen={(t) => {
            setMessage("");
            if (isAdmin || t.created_by === me) {
              setEditing({ ...emptyTask, ...t, details: t.details || "", assigned_to: t.assigned_to || "", due_date: t.due_date || "" });
            } else {
              // Not theirs to edit: show it in the list, where the status and update note can be changed.
              setMode("list");
            }
          }}
        />
      ) : shown.length === 0 ? (
        <p className="muted empty-note">
          {view === "mine"
            ? showDone ? "You have no tasks yet." : "Nothing open for you right now. 🎉"
            : "No tasks here yet. Click “Add task” to add one."}
        </p>
      ) : (
        <ul className="task-list">
          {shown.map((t) => {
            const overdue = t.due_date && t.status !== "done" && t.due_date < now;
            const canEdit = isAdmin || t.created_by === me;
            const canMove = canEdit || t.assigned_to === me;
            return (
              <li key={t.id} className={"task" + (t.status === "done" ? " is-done" : "")}>
                <div className="task-main">
                  <strong className="task-title">{t.title}</strong>
                  <div className="task-meta">
                    <span>{personName(byId[t.assigned_to])}</span>
                    {t.due_date && (
                      <span className={overdue ? "badge st-rejected" : "badge"}>
                        {overdue ? "Overdue · " : "Due "}{formatDue(t.due_date)}
                      </span>
                    )}
                    {t.priority === "high" && <span className="badge st-rejected">High priority</span>}
                    {t.status === "done" && t.completed_at && (
                      <span className="muted">Finished {new Date(t.completed_at).toLocaleDateString()}</span>
                    )}
                  </div>
                  {t.details && <p className="task-details">{t.details}</p>}
                  {t.update_note && <p className="task-note"><span className="muted">Update:</span> {t.update_note}</p>}
                </div>
                <div className="task-side">
                  {canMove ? (
                    <select
                      aria-label={`Status of ${t.title}`}
                      className={"task-status st-" + t.status}
                      value={t.status}
                      onChange={(e) => setStatus(t, e.target.value)}
                    >
                      {taskStatuses.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  ) : (
                    <span className="badge">{statusLabel[t.status]}</span>
                  )}
                  <div className="row-actions">
                    {canMove && <NoteEditor task={t} onSaved={load} />}
                    {canEdit && (
                      <button
                        className="link"
                        onClick={() => {
                          setMessage("");
                          setEditing({
                            ...emptyTask,
                            ...t,
                            details: t.details || "",
                            assigned_to: t.assigned_to || "",
                            due_date: t.due_date || "",
                          });
                        }}
                      >
                        Edit
                      </button>
                    )}
                    {canEdit && <button className="link danger" onClick={() => remove(t)}>Delete</button>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
