"use client";
import { useEffect, useState } from "react";

export type ViewMode = "table" | "grid";

// Remembers the chosen list layout per page in this browser only (a convenience, not shared state).
export function useViewMode(key: string, fallback: ViewMode = "table"): [ViewMode, (v: ViewMode) => void] {
  const [mode, setMode] = useState<ViewMode>(fallback);
  useEffect(() => {
    try { const saved = window.localStorage.getItem(`view:${key}`); if (saved === "table" || saved === "grid") setMode(saved); } catch { /* storage blocked */ }
  }, [key]);
  const change = (next: ViewMode) => { setMode(next); try { window.localStorage.setItem(`view:${key}`, next); } catch { /* storage blocked */ } };
  return [mode, change];
}

export function ViewSwitch({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  return (
    <div className="view-switch" role="group" aria-label="Layout">
      <button type="button" aria-pressed={value === "table"} aria-label="Table view" title="Table view" onClick={() => onChange("table")}>
        {value === "table" && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6" /></svg>}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>
      </button>
      <button type="button" aria-pressed={value === "grid"} aria-label="Card view" title="Card view" onClick={() => onChange("grid")}>
        {value === "grid" && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6" /></svg>}
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></svg>
      </button>
    </div>
  );
}
