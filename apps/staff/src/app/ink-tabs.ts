"use client";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

type Box = { x: number; w: number };
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const activeTab = (nav: HTMLElement) => nav.querySelector<HTMLElement>(':scope > [aria-current="page"], :scope > [aria-selected="true"]');
const boxOf = (el: HTMLElement): Box => ({ x: el.offsetLeft, w: el.offsetWidth });

/**
 * Shared underline for tab bars. The ink stretches like a drop of ink across the old and new tab, overshoots a little and
 * settles on the new one; a faint ghost follows the pointer as a preview. `storeKey` keeps the last position across page
 * loads, so tabs that are separate routes (Analytics) still glide from the previous tab.
 */
export function useGlidingInk(ref: RefObject<HTMLElement | null>, deps: unknown[], storeKey?: string) {
  const prev = useRef<Box | null>(null);
  useLayoutEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    nav.classList.add("ink-tabs");
    const part = (cls: string) => {
      let el = nav.querySelector<HTMLElement>(`:scope > .${cls}`);
      if (!el) { el = document.createElement("span"); el.className = cls; el.setAttribute("aria-hidden", "true"); nav.appendChild(el); }
      return el;
    };
    const ink = part("ink-bar");
    const place = (animate: boolean) => {
      const tab = activeTab(nav);
      if (!tab) { ink.style.opacity = "0"; return; }
      const to = boxOf(tab);
      let from = prev.current;
      if (!from && storeKey) { try { from = JSON.parse(sessionStorage.getItem(`ink:${storeKey}`) ?? "null"); } catch { from = null; } }
      ink.style.opacity = "1"; ink.style.width = `${to.w}px`; ink.style.transform = `translateX(${to.x}px)`;
      if (animate && from && (from.x !== to.x || from.w !== to.w) && !reduced()) {
        const left = Math.min(from.x, to.x), right = Math.max(from.x + from.w, to.x + to.w), dir = Math.sign(to.x - from.x) || 1;
        ink.animate([
          { transform: `translateX(${from.x}px) scaleY(1)`, width: `${from.w}px` },
          { transform: `translateX(${left}px) scaleY(.55)`, width: `${right - left}px`, offset: .42 },
          { transform: `translateX(${to.x + dir * 5}px) scaleY(1.25)`, width: `${Math.max(8, to.w - 6)}px`, offset: .76 },
          { transform: `translateX(${to.x}px) scaleY(1)`, width: `${to.w}px` },
        ], { duration: 560, easing: "cubic-bezier(.55,0,.25,1)" });
        tab.animate([{ transform: "translateY(3px)", opacity: .55 }, { transform: "translateY(-1px)", opacity: 1, offset: .7 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "ease-out" });
      }
      // Keep the chosen tab in view when the bar scrolls sideways on small screens.
      if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: to.x - (nav.clientWidth - to.w) / 2, behavior: reduced() ? "auto" : "smooth" });
      prev.current = to;
      if (storeKey) { try { sessionStorage.setItem(`ink:${storeKey}`, JSON.stringify(to)); } catch { /* storage blocked */ } }
    };
    place(true);
    const resize = () => place(false);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  // Hover preview: a faint ghost slides under the tab the pointer is over.
  useEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    let ghost = nav.querySelector<HTMLElement>(":scope > .ink-ghost");
    if (!ghost) { ghost = document.createElement("span"); ghost.className = "ink-ghost"; ghost.setAttribute("aria-hidden", "true"); nav.appendChild(ghost); }
    const over = (e: PointerEvent) => {
      const tab = (e.target as HTMLElement).closest<HTMLElement>("a, button");
      if (!tab || tab.parentElement !== nav || tab === activeTab(nav)) { ghost!.classList.remove("is-on"); return; }
      const b = boxOf(tab); ghost!.style.width = `${b.w}px`; ghost!.style.transform = `translateX(${b.x}px)`; ghost!.classList.add("is-on");
    };
    const leave = () => ghost!.classList.remove("is-on");
    nav.addEventListener("pointerover", over); nav.addEventListener("pointerleave", leave);
    return () => { nav.removeEventListener("pointerover", over); nav.removeEventListener("pointerleave", leave); };
  }, [ref]);
}
