"use client";
import { useEffect, useState, type ReactNode } from "react";

export type ViewMode = "table" | "grid" | "board";

// Remembers the chosen list layout per page in this browser only (a convenience, not shared state).
export function useViewMode<T extends ViewMode>(key: string, fallback: T, allowed: readonly T[] = ["table", "grid"] as unknown as T[]): [T, (v: T) => void] {
  const [mode, setMode] = useState<T>(fallback);
  useEffect(() => {
    try { const saved = window.localStorage.getItem(`view:${key}`) as T | null; if (saved && allowed.includes(saved)) setMode(saved); } catch { /* storage blocked */ }
  }, [key]);
  const change = (next: T) => { setMode(next); try { window.localStorage.setItem(`view:${key}`, next); } catch { /* storage blocked */ } };
  return [mode, change];
}

const icons: Record<ViewMode, { label: string; path: ReactNode }> = {
  table: { label: "Table view", path: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /> },
  grid: { label: "Card view", path: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></> },
  // Kanban: three columns of different heights
  board: { label: "Board view", path: <><rect x="3.5" y="4" width="4.5" height="15" rx="1" /><rect x="9.75" y="4" width="4.5" height="10" rx="1" /><rect x="16" y="4" width="4.5" height="12.5" rx="1" /></> },
};

export function ViewSwitch<T extends ViewMode>({ value, onChange, options = ["table", "grid"] as unknown as T[] }: { value: T; onChange: (v: T) => void; options?: readonly T[] }) {
  return (
    <div className="view-switch" role="group" aria-label="Layout">
      {options.map(o => (
        <button key={o} type="button" aria-pressed={value === o} aria-label={icons[o].label} title={icons[o].label} onClick={() => onChange(o)}>
          {value === o && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6" /></svg>}
          <svg viewBox="0 0 24 24" aria-hidden="true">{icons[o].path}</svg>
        </button>
      ))}
    </div>
  );
}
