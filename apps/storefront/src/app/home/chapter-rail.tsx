"use client";
import { useEffect, useState } from "react";
import type { Lang } from "@weavelink/auth/language";

// A thread down the left edge with one stitch per homepage chapter. It shows once the hero is behind the reader,
// marks the chapter on screen with a yellow needle, shows every name on hover or focus, and jumps to a chapter on click
// (smoothly when Lenis runs; a plain jump under reduced motion). It hides again at the footer.
const chapters = {
  en: [["belief", "What we believe"], ["factory", "Inside the factory"], ["work", "Who we sew for"], ["awards", "Recognition"], ["reviews", "Reviews"], ["studio", "Make yours"], ["next", "Next step"]],
  vi: [["belief", "Điều chúng tôi tin"], ["factory", "Bên trong xưởng"], ["work", "Chúng tôi may cho ai"], ["awards", "Ghi nhận"], ["reviews", "Đánh giá"], ["studio", "Tự thiết kế"], ["next", "Bước tiếp theo"]],
} as const;

export function ChapterRail({ lang }: { lang: Lang }) {
  const list = chapters[lang];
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
    return () => { spy.disconnect(); vis.disconnect(); };
  }, [list]);
  return <nav aria-label={lang === "vi" ? "Các phần của trang" : "Page sections"} className={`chapter-rail group/rail fixed top-1/2 left-4 z-40 hidden -translate-y-1/2 transition-[opacity,translate] duration-500 lg:block xl:left-6 ${shown ? "opacity-100" : "pointer-events-none -translate-x-4 opacity-0"}`}>
    <ol className="relative flex flex-col gap-1 rounded-full bg-ink/75 px-2 py-3 shadow-[0_14px_40px_-14px_#000] ring-1 ring-paper/15 backdrop-blur-md before:absolute before:inset-y-4 before:left-1/2 before:-translate-x-1/2 before:[border-left:2px_dashed_#FFFFFF40] before:content-['']">
      {list.map(([id, label], i) => {
        const on = id === active;
        return <li key={id} className="relative">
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
