"use client";
import { useEffect, useRef, useState } from "react";
import type { Work } from "./content";
import type { Lang } from "@weavelink/auth/language";
import { copy } from "./copy";
import type { Engine } from "./work-gl";

// "Who we sew for": Dony's real projects on a curved WebGL carousel. It turns by itself while on screen (paused while
// the visitor points at it or uses its buttons), and can be dragged or stepped; the page scrolls past it freely. Without WebGL2, or with reduced motion, the same projects show as a plain grid of cards.
export function WorkCarousel({ work, lang }: { work: Work[]; lang: Lang }) {
  const t = copy(lang).work;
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
    let dead = false, timer = 0, io: IntersectionObserver | undefined;
    void import("./work-gl").then(({ createCarousel }) => {
      if (dead || !canvas.current || !wrap.current) return;
      const font = getComputedStyle(canvas.current).fontFamily || "sans-serif";
      const e = createCarousel(canvas.current, work.map(w => ({ title: w.name, line: w.what, badge: w.partner ? t.partner : t.past, partner: w.partner, img: `/images/dony/work/${w.img}.webp` })), font);
      if (!e) { setGl(false); return; }
      e.onCentre = setCentre;
      engine.current = e;
      const el = wrap.current;
      e.setProgress(0);
      // Turn one card every few seconds while the section is on screen and nobody is pointing at it.
      let seen = false;
      io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; }, { threshold: .35 });
      io.observe(el);
      timer = window.setInterval(() => { if (seen && !el.matches(":hover,:focus-within") && !document.hidden) e.shift(1); }, 4200);
    });
    return () => { dead = true; clearInterval(timer); io?.disconnect(); engine.current?.destroy(); engine.current = null; };
  }, [gl, work, lang]);

  const w = work[centre];
  return <div ref={wrap} className="relative">
    <div className={gl ? "relative flex h-[min(100svh,50rem)] flex-col overflow-hidden" : "flex flex-col"}>
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-4 px-6 pt-12 md:px-12 md:pt-14">
        <div className="flex flex-col gap-4">
          <p className="flex items-center gap-3 text-xs font-extrabold tracking-[.2em] text-thread uppercase"><span className="grid size-9 place-items-center rounded-full border-2 border-thread">03</span>{t.name}</p>
          <h2 className="text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.05] font-extrabold tracking-[-.035em]">{t.title}</h2>
        </div>
        <p className="max-w-sm text-paper/75">{t.lead(work.length)} {gl ? t.turn : ""}</p>
      </div>

      {gl && <>
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full touch-pan-y select-none" />
        {/* Step buttons sit on the stage's edges, level with the cards; the counter and caption sit centred below. */}
        <button type="button" aria-label={t.prev} onClick={() => engine.current?.shift(-1)} className="grid size-14 place-items-center rounded-full bg-paper/10 text-paper ring-1 ring-paper/25 backdrop-blur-md transition-[background-color,color,scale,box-shadow] hover:scale-105 hover:bg-thread hover:text-ink hover:shadow-[0_0_0_6px_#FFF11026] focus-visible:bg-thread focus-visible:text-ink absolute top-1/2 left-4 z-10 md:left-8 lg:left-24 [&_svg]:rotate-180"><svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
        <button type="button" aria-label={t.next} onClick={() => engine.current?.shift(1)} className="grid size-14 place-items-center rounded-full bg-paper/10 text-paper ring-1 ring-paper/25 backdrop-blur-md transition-[background-color,color,scale,box-shadow] hover:scale-105 hover:bg-thread hover:text-ink hover:shadow-[0_0_0_6px_#FFF11026] focus-visible:bg-thread focus-visible:text-ink absolute top-1/2 right-4 z-10 md:right-8 lg:right-24"><svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
        <div className="relative z-10 mt-auto mx-auto flex w-full max-w-3xl flex-col items-center gap-3 px-6 pb-7 text-center">
          <ol aria-hidden="true" className="flex items-center gap-1.5">{work.map((p, i) => <li key={p.name} className={`h-1 rounded-full transition-[width,background-color] duration-500 ${i === centre ? "w-8 bg-thread" : "w-2.5 bg-paper/30"}`} />)}</ol>
          <p aria-live="polite" className="text-sm text-paper/85"><span className="mr-2 font-mono text-thread">{String(centre + 1).padStart(2, "0")} / {work.length}</span><strong className="text-paper">{w.name}</strong> · {w.partner ? t.partner : t.past} · {w.what}</p>
        </div>
      </>}

      {!gl && <div className="mx-auto w-full max-w-7xl px-6 pt-10 pb-24 md:px-12">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {work.map(p => <li key={p.name}>
            <div className="overflow-hidden rounded-2xl border border-paper/10 bg-paper/5 text-paper">
              <img src={`/images/dony/work/${p.img}.webp`} alt="" width="960" height="640" loading="lazy" decoding="async" className="aspect-[3/2] h-auto w-full object-cover" />
              <span className="flex flex-col gap-1 p-4"><strong className="text-lg">{p.name}</strong><span className="text-sm text-paper/75">{p.what} · {p.partner ? t.partner : t.past}</span></span>
            </div>
          </li>)}
        </ul>
      </div>}
    </div>
  </div>;
}
