"use client";
import { useEffect, useRef, useState } from "react";
import type { Review } from "./content";

// Review field (owner brief, 2026-12-21): the real reviews float on a canvas in two depth layers, among blurred blank
// silhouettes that are only decoration. One card at a time is in the spotlight: it grows, rises and gets a soft glow
// behind it while the others recede. With nobody touching the field the spotlight moves on every 3 seconds; hover,
// keyboard focus or a tap holds it. Each card floats on its own slow loop, so the field never moves in step.
// Floating uses the `translate` property and the spotlight uses `scale` and `transform`, so the two never fight.
type Spot = { l: number; t: number; depth: "front" | "mid"; fx: number; fy: number; dur: number };
const spots: Spot[] = [
  { l: 2, t: 9, depth: "front", fx: 4, fy: -8, dur: 7.2 },
  { l: 36, t: 1, depth: "mid", fx: -3, fy: -6, dur: 6.1 },
  { l: 67, t: 13, depth: "front", fx: 5, fy: -9, dur: 8.4 },
  { l: 11, t: 53, depth: "mid", fx: -4, fy: -7, dur: 5.6 },
  { l: 47, t: 49, depth: "front", fx: 3, fy: -10, dur: 7.8 },
];
// Silhouettes: far ones small and very soft, near ones larger. `tablet` ones also show between 768 and 1279 px.
const ghosts = [
  { l: 29, t: 34, w: 12, h: 9, far: false, tablet: true }, { l: 85, t: 50, w: 13, h: 12, far: false, tablet: true },
  { l: 0, t: 40, w: 9, h: 8, far: true, tablet: false }, { l: 40, t: 88, w: 17, h: 9, far: true, tablet: true },
  { l: 79, t: 86, w: 15, h: 10, far: false, tablet: false }, { l: 62, t: 36, w: 8, h: 7, far: true, tablet: false },
  { l: 3, t: 89, w: 11, h: 8, far: true, tablet: false }, { l: 89, t: 1, w: 9, h: 9, far: true, tablet: true },
  { l: 24, t: 0, w: 7, h: 6, far: true, tablet: false },
];
const HOLD_AFTER_TAP = 6000;

function Stars({ n, label }: { n: number; label: string }) {
  return <span role="img" aria-label={label} className="flex gap-0.5 text-thread-ink">
    {Array.from({ length: 5 }, (_, i) => <svg key={i} aria-hidden="true" viewBox="0 0 20 20" className={`size-3.5 ${i < n ? "fill-current" : "fill-ink/15"}`}><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" /></svg>)}
  </span>;
}

// starsLabel is a template with {n}: a server page cannot hand a function to this client component.
function Card({ r, label, starsLabel }: { r: Review; label: string; starsLabel: string }) {
  return <>
    <figcaption className="flex items-center gap-3">
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-dony to-midnight font-extrabold text-thread">{r.name[0]}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <strong className="text-sm leading-tight text-ink">{r.name}</strong>
        {r.role && <span className="text-xs leading-tight text-ink/70">{r.role}</span>}
      </span>
    </figcaption>
    {r.stars && <div className="mt-3"><Stars n={r.stars} label={starsLabel.replace("{n}", String(r.stars))} /></div>}
    <blockquote className="mt-3 text-lg leading-snug font-semibold text-ink">“{r.quote}”</blockquote>
    {r.original && <p lang={r.originalLang} className="mt-2 text-sm text-ink/75 italic">{label}: “{r.original}”</p>}
    <p className="mt-4 text-xs font-semibold tracking-wide text-ink/60">{r.where} · {r.when}</p>
  </>;
}

export function ReviewField({ reviews, originalLabel, starsLabel, fieldLabel }: { reviews: Review[]; originalLabel: string; starsLabel: string; fieldLabel: string }) {
  const [active, setActive] = useState(0), [hold, setHold] = useState(false), [seen, setSeen] = useState(false);
  const field = useRef<HTMLDivElement>(null), tap = useRef<number | undefined>(undefined);

  // The spotlight only moves while the field is on screen, the tab is visible and nobody is holding a card.
  useEffect(() => {
    const el = field.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: .2 });
    io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (hold || !seen || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!document.hidden) setActive(a => (a + 1) % reviews.length); }, 3000);
    return () => clearInterval(t);
  }, [hold, seen, reviews.length]);
  useEffect(() => () => clearTimeout(tap.current), []);

  const take = (i: number) => { clearTimeout(tap.current); setActive(i); setHold(true); };
  const release = () => { clearTimeout(tap.current); setHold(false); };
  // A tap (touch or pen) holds the card for a while, since there is no pointer-leave to end it.
  const tapped = (i: number, e: React.PointerEvent) => { if (e.pointerType === "mouse") return; take(i); tap.current = window.setTimeout(() => setHold(false), HOLD_AFTER_TAP); };

  return <>
    <div ref={field} role="list" aria-label={fieldLabel} className="rv-field relative hidden h-[46rem] md:block">
      {ghosts.map((g, i) => <span key={i} aria-hidden="true" className={`rv-ghost ${g.far ? "is-far" : ""} ${g.tablet ? "" : "hidden xl:block"}`}
        style={{ left: `${g.l}%`, top: `${g.t}%`, width: `${g.w}%`, height: `${g.h}%`, animationDelay: `${i * -1.7}s`, animationDuration: `${8 + (i % 4)}s` }} />)}
      {reviews.map((r, i) => { const s = spots[i % spots.length]; return <div key={r.name} role="listitem" data-active={active === i} data-depth={s.depth} className="rv-slot"
        style={{ left: `${s.l}%`, top: `${s.t}%`, "--fx": `${s.fx}px`, "--fy": `${s.fy}px`, animationDuration: `${s.dur}s`, animationDelay: `${i * -1.3}s` } as React.CSSProperties}>
        <span aria-hidden="true" className="rv-glow" />
        <figure tabIndex={0} className="rv-card" onPointerEnter={e => { if (e.pointerType === "mouse") take(i); }} onPointerLeave={e => { if (e.pointerType === "mouse") release(); }}
          onPointerDown={e => tapped(i, e)} onFocus={() => take(i)} onBlur={release}>
          <Card r={r} label={originalLabel} starsLabel={starsLabel} />
        </figure>
      </div>; })}
    </div>
    {/* Phones: a swipeable row; a tap puts a card in the spotlight. */}
    <ul aria-label={fieldLabel} className="rv-row -mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pt-6 pb-10 md:hidden">
      {reviews.map((r, i) => <li key={r.name} data-active={active === i} className="rv-slot is-row w-[82%] shrink-0 snap-center">
        <span aria-hidden="true" className="rv-glow" />
        <figure tabIndex={0} className="rv-card" onPointerDown={() => setActive(i)} onFocus={() => setActive(i)}><Card r={r} label={originalLabel} starsLabel={starsLabel} /></figure>
      </li>)}
    </ul>
  </>;
}
