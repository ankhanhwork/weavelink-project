"use client";
import { useState, type PointerEvent, type ReactNode } from "react";

/** Award frame: front shows Dony's original photo, the back holds the details and source. */
export function AwardCard({ front, back, title }: { front: ReactNode; back: ReactNode; title: string }) {
  const [open, setOpen] = useState(false);
  const shine = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return <div className="flip relative" data-open={open} onPointerMove={shine}>
    <div className="flip-inner relative grid">
      <div className="flip-face flip-front [grid-area:1/1] overflow-hidden rounded-md bg-paper shadow-[0_30px_60px_-20px_#0000fe66]" aria-hidden={open}>{front}<span className="shine pointer-events-none absolute inset-0" /></div>
      <div className="flip-face flip-back [grid-area:1/1] rounded-md bg-dony-night p-6 text-paper" aria-hidden={!open}>{back}</div>
    </div>
    <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-dony bg-paper px-5 font-bold text-dony transition-transform hover:-translate-y-0.5 active:scale-95">
      {open ? "Show the certificate" : "Read the details"}<span className="sr-only">: {title}</span><span aria-hidden="true">{open ? "↺" : "↻"}</span>
    </button>
  </div>;
}

const colours = [
  { name: "Dony blue", hex: "#0000FE", ink: "#FFF110" },
  { name: "Night", hex: "#0B1030", ink: "#FFFFFF" },
  { name: "White", hex: "#FFFFFF", ink: "#0000FE" },
  { name: "Thread yellow", hex: "#FFF110", ink: "#0000FE" },
] as const;

/** Mini uniform maker: pick a colour, the tee re-dyes and the stitch line runs round it again. */
export function UniformMaker() {
  const [pick, setPick] = useState(0);
  const c = colours[pick];
  return <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
    <svg viewBox="0 0 320 300" className="mx-auto w-full max-w-sm drop-shadow-[0_30px_40px_#0000004d]" role="img" aria-label={`T-shirt preview in ${c.name}`}>
      <path d="M110 20 60 40 10 95l38 34 22-18v170h180V111l22 18 38-34-50-55-50-20c-6 18-26 30-50 30s-44-12-50-30Z" fill={c.hex} stroke="#0B1030" strokeWidth="3" style={{ transition: "fill .6s ease" }} />
      <path key={pick} d="M74 120v152h172V120" fill="none" stroke={c.ink} strokeWidth="3" strokeDasharray="8 7" className="stitch" />
      <text x="160" y="150" textAnchor="middle" fontSize="26" fontWeight="800" fill={c.ink} style={{ transition: "fill .6s ease" }}>YOUR TEAM</text>
      <text x="160" y="182" textAnchor="middle" fontSize="13" fontWeight="700" letterSpacing="3" fill={c.ink}>SEWN BY DONY</text>
    </svg>
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-sm font-bold uppercase tracking-[.14em] text-thread">Pick a fabric colour</legend>
      {colours.map((col, i) => <label key={col.name} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-full border-2 border-paper/30 px-4 py-2 font-semibold transition-[transform,border-color] hover:translate-x-1 has-checked:border-thread">
        <input type="radio" name="tee-colour" className="sr-only" checked={pick === i} onChange={() => setPick(i)} />
        <span className="size-6 rounded-full border-2 border-paper" style={{ background: col.hex }} aria-hidden="true" />{col.name}
      </label>)}
    </fieldset>
  </div>;
}
