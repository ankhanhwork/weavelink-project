"use client";
import {Icon} from "./icon";
import "./unsaved-guard.css";
import { useEffect, useRef, useState } from "react";

// Unsaved-changes guard shared by every Storefront and Staff page that has a Save action (owner request 2026-11-26).
// One dialog for every way of leaving: in-app links (header, breadcrumb, back arrow), browser Back and, through the
// browser's own prompt, reload / close. Discard on the left, Keep editing, Save & leave (when the page can save) on the right.
let leaving = false;

/** Leave to `to` ("back" = the page before this one) without asking again. */
export function leaveTo(to: string) {
  leaving = true;
  if (to === "back") history.go(-2); else window.location.assign(to);
}

export function UnsavedGuard({ dirty, onSave, canSave = true }: {
  dirty: boolean;
  /** Save, then call leaveTo(to) on success (stay and show the error on failure). Omit when the page cannot save in one step. */
  onSave?: (to: string) => void | Promise<void>;
  canSave?: boolean;
}) {
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => { leaving = false; }, []);
  // In-app links: an in-page dialog, because some browsers and embedded previews skip window.confirm.
  useEffect(() => {
    const guard = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || leaving || !dirtyRef.current || a.target === "_blank" || a.hasAttribute("download") || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const to = new URL(a.href, location.href);
      if (to.origin === location.origin && to.pathname === location.pathname && to.search === location.search) return;
      e.preventDefault(); e.stopPropagation(); setTarget(a.href);
    };
    document.addEventListener("click", guard, true);
    return () => document.removeEventListener("click", guard, true);
  }, []);
  // Browser Back: while dirty an extra history entry is kept, so Back first lands on it and the dialog asks.
  useEffect(() => {
    if (dirty && !history.state?.wlUnsaved) history.pushState({ ...history.state, wlUnsaved: true }, "");
    const pop = () => { if (leaving || !dirtyRef.current) return; history.pushState({ ...history.state, wlUnsaved: true }, ""); setTarget("back"); };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [dirty]);
  // Reload / close: browsers only allow their own prompt.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (!leaving && dirtyRef.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  // Esc keeps editing.
  useEffect(() => {
    if (!target) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setTarget(null); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [target]);

  if (!target) return null;
  const quickSave = !!onSave && canSave;
  return <div className="unsaved-modal" role="presentation" onClick={e => { if (e.target === e.currentTarget) setTarget(null); }}>
    <div className="unsaved-card" role="alertdialog" aria-modal="true" aria-labelledby="unsaved-title" aria-describedby="unsaved-text">
      <div className="unsaved-head"><h2 id="unsaved-title">Leave this page?</h2><button type="button" className="unsaved-x" aria-label="Close and keep editing" onClick={() => setTarget(null)}><Icon name="close" /></button></div>
      <p id="unsaved-text">You have unsaved changes. If you leave now, your recent edits will be lost.</p>
      <div className="unsaved-actions">
        <button type="button" className="unsaved-discard" onClick={() => { const to = target; setTarget(null); leaveTo(to); }}>Discard &amp; leave</button>
        <span className="unsaved-gap" />
        {quickSave ? <>
          <button type="button" className="unsaved-secondary" onClick={() => setTarget(null)}>Keep editing</button>
          <button type="button" className="unsaved-primary" autoFocus onClick={() => { const to = target; setTarget(null); void onSave!(to); }}>Save &amp; leave</button>
        </> : <button type="button" className="unsaved-primary" autoFocus onClick={() => setTarget(null)}>Stay on page</button>}
      </div>
    </div>
  </div>;
}
