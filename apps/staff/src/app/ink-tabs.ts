"use client";
import { useLayoutEffect, useRef, type RefObject } from "react";

type Box = { x: number; w: number };
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const activeTab = (nav: HTMLElement) => nav.querySelector<HTMLElement>(':scope > [aria-current="page"], :scope > [aria-selected="true"]');
const boxOf = (el: HTMLElement): Box => ({ x: el.offsetLeft, w: el.offsetWidth });
const at = (x: number, w: number) => ({ transform: `translateX(${x}px)`, width: `${w}px` });

/**
 * Shared underline for every Staff tab bar (Contracts, template editor, Products, Analytics, Sales pipeline).
 * The ink moves like a caterpillar: the leading edge reaches the new tab first and the trailing edge follows, so the bar
 * stretches briefly and lands without bounce. A faint ghost previews the tab under the pointer. `storeKey` keeps the last
 * position across page loads, so tabs that are separate routes (Analytics) still glide from the previous tab.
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
    const ink = part("ink-bar"), ghost = part("ink-ghost");
    const place = (animate: boolean) => {
      const tab = activeTab(nav);
      if (!tab) { ink.style.opacity = "0"; return; }
      const to = boxOf(tab);
      let from = prev.current;
      if (!from && storeKey) { try { from = JSON.parse(sessionStorage.getItem(`ink:${storeKey}`) ?? "null"); } catch { from = null; } }
      ink.style.opacity = "1"; Object.assign(ink.style, at(to.x, to.w));
      if (animate && from && (from.x !== to.x || from.w !== to.w) && !reduced()) {
        const fromR = from.x + from.w, toR = to.x + to.w, right = to.x >= from.x;
        // Leading edge arrives at 55% of the way; the trailing edge has only covered a quarter of the distance.
        const midL = right ? from.x + (to.x - from.x) * .25 : to.x, midR = right ? toR : fromR + (toR - fromR) * .25;
        ink.animate([at(from.x, from.w), { ...at(midL, midR - midL), offset: .55 }, at(to.x, to.w)],
          { duration: 380, easing: "cubic-bezier(.45,0,.2,1)" });
      }
      // Keep the chosen tab in view when the bar scrolls sideways on small screens.
      if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: to.x - (nav.clientWidth - to.w) / 2, behavior: reduced() ? "auto" : "smooth" });
      prev.current = to;
      if (storeKey) { try { sessionStorage.setItem(`ink:${storeKey}`, JSON.stringify(to)); } catch { /* storage blocked */ } }
    };
    place(true);
    const resize = () => place(false);
    // Hover preview: a faint ghost slides under the tab the pointer is over.
    const over = (e: PointerEvent) => {
      const tab = (e.target as HTMLElement).closest<HTMLElement>("a, button");
      if (!tab || tab.parentElement !== nav || tab === activeTab(nav)) { ghost.classList.remove("is-on"); return; }
      const b = boxOf(tab); Object.assign(ghost.style, at(b.x, b.w)); ghost.classList.add("is-on");
    };
    const leave = () => ghost.classList.remove("is-on");
    window.addEventListener("resize", resize);
    nav.addEventListener("pointerover", over); nav.addEventListener("pointerleave", leave);
    return () => { window.removeEventListener("resize", resize); nav.removeEventListener("pointerover", over); nav.removeEventListener("pointerleave", leave); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
