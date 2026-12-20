"use client";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@weavelink/auth/language";

// The page's one running thread: a dashed line down the left edge that is sewn in yellow as the reader goes down the
// page, with one stitch per block, grouped by act (a small gap between acts). It shows once the hero is behind the
// reader, marks the block on screen with a yellow needle, shows every name on hover or focus, and jumps to a block on
// click (smoothly when Lenis runs; a plain jump under reduced motion). It hides again at the footer.
const chapters = {
  en: [["belief", "What we believe"], ["factory", "Inside the factory"], ["proof", "Recognition & reviews"], ["work", "Who we sew for"], ["studio", "Make yours"]],
  vi: [["belief", "Điều chúng tôi tin"], ["factory", "Bên trong xưởng"], ["proof", "Ghi nhận & đánh giá"], ["work", "Chúng tôi may cho ai"], ["studio", "Tự thiết kế"]],
} as const;

export function ChapterRail({ lang }: { lang: Lang }) {
  const list = chapters[lang];
  const sewn = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(""), [shown, setShown] = useState(false);
  useEffect(() => {
    const els = list.map(([id]) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setActive(e.target.id); }), { rootMargin: "-45% 0px -50% 0px" });
    els.forEach(e => spy.observe(e));
    const hero = document.querySelector(".story > section"), foot = document.querySelector("footer");
    let pastHero = false, atFoot = false;
    const vis = new IntersectionObserver(es => es.forEach(e => {
      if (e.target === hero) pastHero = !e.isIntersecting && e.boundingClientRect.top < 0;
      else atFoot = e.isIntersecting;
      setShown(pastHero && !atFoot);
    }), { threshold: 0, rootMargin: "0px 0px -40% 0px" });
    if (hero) vis.observe(hero);
    if (foot) vis.observe(foot);
    // Sew the thread as far as the reader has come down the page.
    let raf = 0;
    const sew = () => { raf = 0; const max = document.documentElement.scrollHeight - innerHeight; sewn.current?.style.setProperty("--sewn", String(Math.min(1, Math.max(0, scrollY / Math.max(max, 1))))); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(sew); };
    sew(); addEventListener("scroll", onScroll, { passive: true });
    return () => { spy.disconnect(); vis.disconnect(); removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, [list]);
  return <nav aria-label={lang === "vi" ? "Các phần của trang" : "Page sections"} className={`chapter-rail group/rail fixed top-1/2 left-4 z-40 hidden -translate-y-1/2 transition-[opacity,translate] duration-500 lg:block xl:left-6 ${shown ? "opacity-100" : "pointer-events-none -translate-x-4 opacity-0"}`}>
    <ol className="relative flex flex-col gap-1 rounded-full bg-ink/75 px-2 py-3 shadow-[0_14px_40px_-14px_#000] ring-1 ring-paper/15 backdrop-blur-md before:absolute before:inset-y-4 before:left-1/2 before:-translate-x-1/2 before:[border-left:2px_dashed_#FFFFFF40] before:content-[''] after:absolute after:top-4 after:left-1/2 after:h-[calc(100%-2rem)] after:w-[2px] after:-translate-x-1/2 after:origin-top after:[transform:scaleY(var(--sewn,0))] after:rounded-full after:bg-thread after:shadow-[0_0_8px_#FFF110] after:content-['']" ref={sewn}>
      {list.map(([id, label], i) => {
        const on = id === active;
        // A small gap opens between acts: 01 | 02 (factory, proof) | 03 (work, studio).
        return <li key={id} className={`relative ${id === "factory" || id === "work" ? "mt-3" : ""}`}>
          <a href={`#${id}`} aria-current={on ? "location" : undefined} className="peer relative grid size-7 place-items-center rounded-full no-underline outline-offset-2 focus-visible:outline-2 focus-visible:outline-thread">
            <span aria-hidden="true" className={`block w-[3px] rounded-full transition-[height,background-color,box-shadow] duration-300 ${on ? "h-5 bg-thread shadow-[0_0_12px_#FFF110]" : "h-2.5 bg-paper/60 group-hover/rail:bg-paper"}`} />
            <span className="sr-only">{label}</span>
          </a>
          <span aria-hidden="true" className={`pointer-events-none absolute top-1/2 left-full ml-3 -translate-y-1/2 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap shadow-lg transition-[opacity,translate] duration-300 ${on ? "bg-thread text-ink" : "bg-ink/90 text-paper"} opacity-0 -translate-x-1 group-hover/rail:translate-x-0 group-hover/rail:opacity-100 peer-focus-visible:translate-x-0 peer-focus-visible:opacity-100`}><span className="mr-1.5 font-mono opacity-70">0{i + 1}</span>{label}</span>
        </li>;
      })}
    </ol>
  </nav>;
}
