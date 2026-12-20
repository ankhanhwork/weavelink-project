"use client";
import { useEffect, useState } from "react";
import type { Review } from "./content";

// Review field: real reviews float among blank ghost cards at different depths. The card in focus comes forward,
// sharpens and glows; with no pointer on the field the focus moves on by itself.
const spots = [{ l: 2, t: 6 }, { l: 35, t: 0 }, { l: 68, t: 9 }, { l: 13, t: 52 }, { l: 50, t: 47 }];
const ghosts = [
  { l: 29, t: 33, w: 13, h: 9 }, { l: 84, t: 46, w: 14, h: 12 }, { l: 1, t: 37, w: 10, h: 8 }, { l: 44, t: 86, w: 18, h: 10 },
  { l: 78, t: 83, w: 16, h: 11 }, { l: 60, t: 34, w: 9, h: 7 }, { l: 2, t: 88, w: 12, h: 8 }, { l: 90, t: 2, w: 9, h: 8 },
];

function Card({ r, label }: { r: Review; label: string }) {
  return <>
    <blockquote className="text-lg leading-snug font-semibold text-ink">“{r.quote}”</blockquote>
    {r.original && <p lang={r.originalLang} className="mt-2 text-sm text-ink/80 italic">{label}: “{r.original}”</p>}
    <figcaption className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink">
      <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-dony to-midnight font-extrabold text-thread">{r.name[0]}</span>
      <span><strong>{r.name}</strong>{r.role && <> · {r.role}</>}</span>
      <span className="text-ink/80">{r.where}, {r.when}</span>
    </figcaption>
  </>;
}

export function ReviewField({ reviews, originalLabel }: { reviews: Review[]; originalLabel: string }) {
  const [active, setActive] = useState(0), [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActive(a => (a + 1) % reviews.length), 3600);
    return () => clearInterval(t);
  }, [hold, reviews.length]);

  return <>
    <div className="review-field relative hidden h-[44rem] md:block" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
      {ghosts.map((g, i) => <span key={i} aria-hidden="true" className="ghost absolute rounded-2xl bg-paper/70 shadow-[0_10px_30px_-18px_#0B103055]" style={{ left: `${g.l}%`, top: `${g.t}%`, width: `${g.w}%`, height: `${g.h}%`, animationDelay: `${i * -1.3}s` }} />)}
      {reviews.map((r, i) => <figure key={r.name} tabIndex={0} data-active={active === i} onPointerEnter={() => setActive(i)} onFocus={() => { setActive(i); setHold(true); }} onBlur={() => setHold(false)}
        className="review-card absolute w-[31%] rounded-2xl bg-paper p-6 outline-none" style={{ left: `${spots[i % spots.length].l}%`, top: `${spots[i % spots.length].t}%` }}>
        <span aria-hidden="true" className="review-glow pointer-events-none absolute -inset-4 -z-10 rounded-[2rem]" />
        <Card r={r} label={originalLabel} />
      </figure>)}
    </div>
    <ul className="flex flex-col gap-4 md:hidden">
      {reviews.map(r => <li key={r.name}><figure className="relative rounded-2xl bg-paper p-6 shadow-[0_20px_40px_-24px_#0B103066]"><Card r={r} label={originalLabel} /></figure></li>)}
    </ul>
  </>;
}
