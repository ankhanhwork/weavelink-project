"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./admin/analytics/icons";

const shortDay = (d: string) => d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "…";
// One chip for a From/To date range: shows the range once set and opens a small popover; closes on outside click or Escape.
export function DateRangeChip({ label, from, to, onFrom, onTo, min, max, toLabel = "To" }: { label: string; from: string; to: string; onFrom: (v: string) => void; onTo: (v: string) => void; min?: string; max?: string; toLabel?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => { const d = ref.current; if (d?.open && !(e instanceof KeyboardEvent && e.key !== "Escape") && !(e.type === "pointerdown" && d.contains(e.target as Node))) d.open = false; };
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, []);
  // Open towards whichever side has room so the popover never runs off the page.
  const fit = () => { const d = ref.current, pop = d?.querySelector<HTMLElement>(".s36-pop"); if (!d?.open || !pop) return; pop.style.left = ""; pop.style.right = ""; const r = pop.getBoundingClientRect(), vw = document.documentElement.clientWidth; if (r.right > vw - 8) { pop.style.left = "auto"; pop.style.right = "0"; } };
  return <details ref={ref} onToggle={fit} className={`s36-chip s36-dates${from || to ? " is-on" : ""}`}>
    <summary><Icon name="calendar"/>{from || to ? <span>{shortDay(from)} – {shortDay(to)}</span> : <span>{label}</span>}<Icon name="chevron"/></summary>
    <div className="s36-pop"><label>From<input type="date" value={from} min={min} max={to || max} onChange={e => onFrom(e.target.value)}/></label><label>{toLabel}<input type="date" value={to} min={from || min} max={max} onChange={e => onTo(e.target.value)}/></label></div>
  </details>;
}

// The table footer is shared with the Storefront (packages/auth).
export {TableFooter} from "@weavelink/auth/table-footer";

// Row actions behind a "⋯" button, like the products list. Closes on outside click and Escape.
export function RowMenu({ label = "Actions", children }: { label?: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => { const d = ref.current; if (d?.open && !(e instanceof KeyboardEvent && e.key !== "Escape") && !(e.type === "pointerdown" && d.contains(e.target as Node))) d.open = false; };
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, []);
  return (
    <details className="row-menu" ref={ref}>
      <summary aria-label={label}><span aria-hidden="true">•••</span></summary>
      <div className="row-menu-panel" onClick={e => { if ((e.target as HTMLElement).closest("a,button:not([data-keep-open])") && ref.current) ref.current.open = false; }}>{children}</div>
    </details>
  );
}
