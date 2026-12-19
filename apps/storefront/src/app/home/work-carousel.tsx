"use client";
import { useEffect, useRef, useState } from "react";
import type { Brand, Work } from "./content";
import type { Engine } from "./work-gl";

// "Who we sew for": Dony's real projects on a curved WebGL carousel that turns as the visitor scrolls (the stage stays
// put) or drags. Without WebGL2, or with reduced motion, the same projects show as a plain grid of cards.
const PENDING = "[CHỜ XÁC MINH]";

export function WorkCarousel({ work, alsoFor }: { work: Work[]; alsoFor: Brand[] }) {
  const wrap = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), engine = useRef<Engine | null>(null);
  const [gl, setGl] = useState(false), [centre, setCentre] = useState(0);

  // Start the engine once the section is within a screen of the viewport.
  useEffect(() => {
    const el = wrap.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setGl(true); } }, { rootMargin: "100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!gl || !canvas.current || !wrap.current) return;
    let dead = false, onScroll = () => {};
    void import("./work-gl").then(({ createCarousel }) => {
      if (dead || !canvas.current || !wrap.current) return;
      const font = getComputedStyle(canvas.current).fontFamily || "sans-serif";
      const e = createCarousel(canvas.current, work.map(w => ({ title: w.name, line: w.what, badge: w.status, pending: !!w.pending, img: `/images/dony/work/${w.img}.webp` })), font);
      if (!e) { setGl(false); return; }
      e.onCentre = setCentre;
      e.onOpen = i => window.open(work[i].source, "_blank", "noopener");
      engine.current = e;
      const el = wrap.current;
      onScroll = () => { const r = el.getBoundingClientRect(), span = r.height - innerHeight; e.setProgress(Math.min(1, Math.max(0, -r.top / Math.max(span, 1)))); };
      onScroll(); addEventListener("scroll", onScroll, { passive: true });
    });
    return () => { dead = true; removeEventListener("scroll", onScroll); engine.current?.destroy(); engine.current = null; };
  }, [gl, work]);

  const w = work[centre];
  return <div ref={wrap} className={gl ? "relative h-[360svh] md:h-[420svh]" : "relative"}>
    <div className={gl ? "sticky top-0 flex h-svh flex-col overflow-hidden" : "flex flex-col"}>
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-4 px-6 pt-20 md:px-12 md:pt-24">
        <div className="flex flex-col gap-4">
          <p className="flex items-center gap-3 text-xs font-extrabold tracking-[.2em] text-thread uppercase"><span className="grid size-9 place-items-center rounded-full border-2 border-thread">03</span>Who we sew for</p>
          <h2 className="text-[clamp(2rem,4.4vw,3.8rem)] leading-[1] font-extrabold tracking-[-.035em]">One thread, many teams.</h2>
        </div>
        <p className="max-w-sm text-paper/75">{work.length} projects from Dony's own posts. {gl ? "Scroll or drag to turn; click a card to open the post." : ""}</p>
      </div>

      {gl && <>
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full touch-pan-y select-none" />
        <div className="relative z-10 mt-auto mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-6 pb-8 md:px-12">
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous project" onClick={() => engine.current?.shift(-1)} className="grid size-11 place-items-center rounded-full border border-paper/30 text-paper transition-[transform,border-color,color] hover:-translate-x-0.5 hover:border-thread hover:text-thread">←</button>
            <button type="button" aria-label="Next project" onClick={() => engine.current?.shift(1)} className="grid size-11 place-items-center rounded-full border border-paper/30 text-paper transition-[transform,border-color,color] hover:translate-x-0.5 hover:border-thread hover:text-thread">→</button>
            <p className="ml-3 font-mono text-sm text-thread" aria-hidden="true">{String(centre + 1).padStart(2, "0")} / {work.length}</p>
          </div>
          <p aria-live="polite" className="text-sm text-paper/85"><strong className="text-paper">{w.name}</strong> · {w.status} · {w.what} {w.pending && <mark className="rounded bg-thread px-1.5 py-0.5 text-[.7rem] font-bold text-ink">{PENDING}</mark>} · <a href={w.source} target="_blank" rel="noreferrer" className="text-paper underline underline-offset-4 hover:text-thread">Dony's post ↗</a></p>
          <p className="text-xs text-paper/70">Also sewn for: {alsoFor.map(b => b.name).join(" · ")}</p>
        </div>
      </>}

      {!gl && <div className="mx-auto w-full max-w-7xl px-6 pt-10 pb-24 md:px-12">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {work.map(p => <li key={p.name}>
            <a href={p.source} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-2xl border border-paper/10 bg-paper/5 text-paper no-underline transition-transform hover:-translate-y-1">
              <img src={`/images/dony/work/${p.img}.webp`} alt="" width="960" height="640" loading="lazy" decoding="async" className="aspect-[3/2] h-auto w-full object-cover" />
              <span className="flex flex-col gap-1 p-4"><strong className="text-lg">{p.name}</strong><span className="text-sm text-paper/75">{p.what} · {p.status}{p.pending && <> <mark className="rounded bg-thread px-1.5 py-0.5 text-[.7rem] font-bold text-ink">{PENDING}</mark></>}</span></span>
            </a>
          </li>)}
        </ul>
        <p className="mt-6 text-xs text-paper/70">Also sewn for: {alsoFor.map(b => b.name).join(" · ")}</p>
      </div>}
    </div>
  </div>;
}
