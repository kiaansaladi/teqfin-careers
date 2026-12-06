"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { CERTIFICATIONS as STATIC_FILTER_GROUPS } from "./filters";

// Certifications are managed by admins in Team dashboard → Certifications
// (table public.certifications, see supabase/13_companies_and_certifications.sql).
// Until that table exists, the built-in lists in lib/filters.js are used, so nothing breaks.

export const CERT_COLUMNS = "id, name, area, issuer, level, why, url, show_on_page, use_in_filters, sort_order";

export const isMissingTable = (error) => ["42P01", "PGRST205"].includes(error?.code);

// [{ group: "Cybersecurity", items: ["CISSP", ...] }] for the job filters and the job form.
export function filterGroups(rows) {
  const groups = [];
  const byArea = new Map();
  for (const c of sortCerts(rows).filter((c) => c.use_in_filters)) {
    if (!byArea.has(c.area)) {
      const g = { group: c.area, items: [] };
      byArea.set(c.area, g);
      groups.push(g);
    }
    byArea.get(c.area).items.push(c.name);
  }
  return groups;
}

export function sortCerts(rows) {
  // Keep areas in a steady order: the order they were first created in.
  const firstId = new Map();
  rows.forEach((c) => firstId.set(c.area, Math.min(firstId.get(c.area) ?? Infinity, c.id)));
  return [...rows].sort(
    (a, b) => firstId.get(a.area) - firstId.get(b.area) || a.sort_order - b.sort_order || a.name.localeCompare(b.name)
  );
}

// The certification groups for filters, loaded once per page.
export function useCertFilterGroups() {
  const [groups, setGroups] = useState(STATIC_FILTER_GROUPS);
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    supabase
      .from("certifications")
      .select(CERT_COLUMNS)
      .then(({ data, error }) => {
        if (cancelled || error || !data || data.length === 0) return;
        setGroups(filterGroups(data));
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return groups;
}
