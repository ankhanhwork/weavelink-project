"use client";
import { useEffect, useRef, type ReactNode } from "react";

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
