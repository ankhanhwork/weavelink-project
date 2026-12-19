"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { Lang } from "@weavelink/auth/language";
import { copy } from "./copy";

// 360° outfit display. Each garment is 72 rendered photos (5° apart) with a matching mask, already used by the
// WeaveLink designer (/design-templates/*-spin-v1). Frames are cut out on a canvas so the garment floats on the hero.
const items = [
  { id: "tee-spin-v1", name: "T-shirt" },
  { id: "polo-spin-v1", name: "Polo" },
  { id: "shirt-office-spin-v1", name: "Office shirt" },
  { id: "jacket-single-spin-v1", name: "Work jacket" },
  { id: "ppe-vest-spin-v1", name: "Safety vest" },
  { id: "cap-baseball-spin-v1", name: "Cap" },
] as const;
const colours = [
  { id: "navy", name: "Navy", hex: "#1D2A4A" },
  { id: "white", name: "White", hex: "#F2F2F2" },
  { id: "black", name: "Black", hex: "#151515" },
] as const;
// Close-ups of embroidery sewn at Dony (garment.dony.vn, used with Dony's permission). x/y in % of the stage, d = depth.
const chips = [
  { src: "/images/dony/emb-ben-thanh.webp", label: "Bến Thành Restaurant", x: -4, y: 8, d: 1.6, s: 26 },
  { src: "/images/dony/emb-laurel.webp", label: "Gold laurel crest", x: 78, y: 2, d: 1, s: 20 },
  { src: "/images/dony/emb-vietcombank.webp", label: "Vietcombank", x: 84, y: 58, d: 2, s: 24 },
  { src: "/images/dony/emb-chivago.webp", label: "Chivago", x: -8, y: 66, d: 1.2, s: 20 },
] as const;
const N = 72, S = 720;

const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.decoding = "async"; i.onload = () => ok(i); i.onerror = fail; i.src = src; });

export function OutfitDisplay({ lang }: { lang: Lang }) {
  const t = copy(lang).outfit;
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null), readout = useRef<HTMLSpanElement>(null);
  const [item, setItem] = useState(0), [colour, setColour] = useState(1), [touched, setTouched] = useState(false), [warm, setWarm] = useState(false);
  const st = useRef({ angle: 0, frame: 0, key: "", cache: new Map<string, HTMLCanvasElement>(), drag: null as null | { x: number; a: number; t: number; px: number }, vel: 0, seen: false });

  const frameKey = (k: number) => `${st.current.key}/${k}`;
  const cut = useCallback(async (key: string, k: number) => {
    const id = `${key}/${k}`, c = st.current.cache;
    if (c.has(id)) return c.get(id)!;
    const n = String(k).padStart(2, "0"), [img, mask] = await Promise.all([load(`/design-templates/${key}/${n}.webp`), load(`/design-templates/${key}/m${n}.png`)]);
    const off = document.createElement("canvas"); off.width = off.height = S;
    const x = off.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(mask, 0, 0, S, S); const m = x.getImageData(0, 0, S, S).data;
    x.clearRect(0, 0, S, S); x.drawImage(img, 0, 0, S, S);
    const p = x.getImageData(0, 0, S, S); for (let i = 3; i < p.data.length; i += 4) p.data[i] = m[i - 3];
    x.putImageData(p, 0, 0); c.set(id, off); return off;
  }, []);

  // Draws any angle, not only the 5° steps: the two nearest photos are blended, so turning looks continuous.
  const draw = useCallback((angle: number) => {
    const s = st.current; s.angle = ((angle % 360) + 360) % 360;
    const f = s.angle / 5, k0 = Math.floor(f) % N, k1 = (k0 + 1) % N, t = f - Math.floor(f); s.frame = k0;
    const deg = Math.round(s.angle) % 360;
    stage.current?.style.setProperty("--deg", s.angle.toFixed(1));
    if (readout.current) readout.current.textContent = `${String(deg).padStart(3, "0")}°`;
    canvas.current?.setAttribute("aria-valuenow", String(deg));
    const a = s.cache.get(frameKey(k0)), b = s.cache.get(frameKey(k1));
    const ctx = canvas.current?.getContext("2d");
    if (ctx && (a || b)) {
      ctx.clearRect(0, 0, S, S); ctx.globalAlpha = 1; ctx.drawImage((a ?? b)!, 0, 0);
      if (a && b && t > .02) { ctx.globalAlpha = t; ctx.drawImage(b, 0, 0); ctx.globalAlpha = 1; }
    }
    if (!a) { const key = s.key; void cut(key, k0).then(() => { if (s.key === key && s.frame === k0) draw(s.angle); }).catch(() => {}); }
  }, [cut]);

  // Show the current angle at once. The other 71 angles load only once the display is "warm": on the first touch,
  // or on mouse devices at the first mouse move or wheel, so they never compete with the first paint.
  useEffect(() => {
    const s = st.current, key = `${items[item].id}/${colours[colour].id}`; s.key = key; let live = true;
    draw(s.angle);
    if (warm) void (async () => { for (let d = 1; d < N && live; d++) { try { await cut(key, (s.frame + d) % N); } catch { /* skip a missing frame */ } await new Promise(r => setTimeout(r, 16)); } })();
    return () => { live = false; };
  }, [item, colour, warm, cut, draw]);
  useEffect(() => {
    if (!matchMedia("(hover: hover)").matches) return;
    // First sign of a person (mouse move, wheel, touch, key; not "scroll", which scripts also fire): start loading the turn and the slow spin.
    const evs = ["pointermove", "wheel", "touchstart", "keydown"] as const, go = () => { setWarm(true); off(); };
    const off = () => evs.forEach(e => window.removeEventListener(e, go));
    evs.forEach(e => window.addEventListener(e, go, { once: true, passive: true }));
    return off;
  }, []);

  // One frame loop for the slow turntable spin (mouse devices, until touched) and for the glide after a drag.
  useEffect(() => {
    if (!warm || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const s = st.current, io = new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; });
    if (stage.current) io.observe(stage.current);
    let raf = 0, last = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, .05); last = now;
      if (s.seen && !s.drag) {
        if (Math.abs(s.vel) > .5) { s.vel *= Math.exp(-3.5 * dt); draw(s.angle + s.vel * dt); }
        else if (!touched) draw(s.angle + 32 * dt);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [touched, warm, draw]);

  const down = (e: PointerEvent<HTMLCanvasElement>) => { e.currentTarget.setPointerCapture(e.pointerId); st.current.drag = { x: e.clientX, a: st.current.angle, t: performance.now(), px: e.clientX }; st.current.vel = 0; setTouched(true); setWarm(true); };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = st.current.drag; if (!d) return;
    const k = 300 / e.currentTarget.clientWidth, now = performance.now();
    st.current.vel = -((e.clientX - d.px) * k) / Math.max((now - d.t) / 1000, 1 / 120); d.px = e.clientX; d.t = now;
    draw(d.a - (e.clientX - d.x) * k);
  };
  const up = () => { const d = st.current.drag; st.current.drag = null; if (d && performance.now() - d.t > 80) st.current.vel = 0; };
  const key = (e: KeyboardEvent<HTMLCanvasElement>) => { const step = { ArrowLeft: 1, ArrowRight: -1, ArrowUp: 1, ArrowDown: -1 }[e.key]; if (step) { e.preventDefault(); setTouched(true); setWarm(true); draw(st.current.angle + step * (e.shiftKey ? 45 : 5)); } };
  const tilt = (e: PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); e.currentTarget.style.setProperty("--my", ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); };

  return <div className="flex flex-col items-center gap-5">
    <div ref={stage} onPointerMove={tilt} className="outfit relative aspect-square w-[min(90vw,40rem)] select-none">
      <span aria-hidden="true" className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_calc(50%+var(--mx,0)*20%)_calc(45%+var(--my,0)*20%),#3D4BFF66,transparent_62%)]" />
      <div aria-hidden="true" className="absolute inset-x-[8%] bottom-[2%] h-[26%] [perspective:600px]">
        <div className="size-full rounded-full bg-[radial-gradient(closest-side,#FFF11040,#0000FE33_55%,transparent)] [transform:rotateX(72deg)]" />
        <svg viewBox="0 0 200 200" className="absolute inset-0 size-full [transform:rotateX(72deg)_rotate(calc(var(--deg,0)*-1deg))]"><circle cx="100" cy="100" r="96" fill="none" stroke="#FFF110" strokeWidth="1.2" strokeDasharray="2 6" /><circle cx="100" cy="100" r="80" fill="none" stroke="#ffffff40" strokeWidth=".8" /><path d="M100 4v12" stroke="#FFF110" strokeWidth="3" /></svg>
      </div>
      <canvas ref={canvas} width={S} height={S} tabIndex={0} role="slider" aria-label={t.turn(t.garments[item])} aria-valuemin={0} aria-valuemax={355} aria-valuenow={0} aria-valuetext={`${t.garments[item]}, ${t.colours[colour]}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        className="relative z-10 size-full cursor-grab touch-pan-y drop-shadow-[0_40px_50px_#000000aa] active:cursor-grabbing" />
      {chips.map((c, ci) => <figure key={c.src} className="chip group absolute z-20 [transform:translate3d(calc(var(--mx,0)*var(--d)*-18px),calc(var(--my,0)*var(--d)*-18px),0)]" style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.s}%`, "--d": c.d } as CSSProperties}>
        <div className="float overflow-hidden rounded-2xl border border-paper/25 shadow-[0_20px_40px_-12px_#000000cc] transition-[transform,box-shadow] duration-500 group-hover:scale-110 group-hover:shadow-[0_0_0_2px_#FFF110,0_0_40px_#FFF11066]" style={{ animationDelay: `${c.d * -1.7}s` }}>
          <img src={c.src} alt={`${t.embroidery}: ${t.chips[ci]}`} width="600" height="600" loading="lazy" decoding="async" className="aspect-square h-auto w-full object-cover" />
        </div>
        <figcaption className="pointer-events-none mt-2 text-center text-[11px] font-bold tracking-wide text-paper/0 transition-colors group-hover:text-thread">{t.chips[ci]}</figcaption>
      </figure>)}
      <p aria-hidden="true" className="absolute top-[4%] left-1/2 z-20 -translate-x-1/2 rounded-full border border-paper/20 bg-abyss/60 px-3 py-1 font-mono text-xs text-thread backdrop-blur"><span ref={readout}>000°</span></p>
      {!touched && <p aria-hidden="true" className="hint absolute bottom-[14%] left-1/2 z-20 -translate-x-1/2 rounded-full bg-paper px-4 py-2 text-xs font-bold whitespace-nowrap text-ink shadow-lg">{t.hint}</p>}
    </div>
    <div className="flex flex-col items-center gap-3">
      <div role="radiogroup" aria-label={t.garment} className="flex flex-wrap justify-center gap-2">
        {items.map((g, i) => <button key={g.id} type="button" role="radio" aria-checked={item === i} onClick={() => { setItem(i); setWarm(true); }} className={`min-h-10 rounded-full border px-4 text-sm font-bold transition-[transform,background-color,color,border-color] hover:-translate-y-0.5 ${item === i ? "border-thread bg-thread text-ink" : "border-paper/25 text-paper hover:border-thread"}`}>{t.garments[i]}</button>)}
      </div>
      <div role="radiogroup" aria-label={t.colour} className="flex items-center gap-3">
        {colours.map((c, i) => <button key={c.id} type="button" role="radio" aria-checked={colour === i} aria-label={t.colours[i]} onClick={() => { setColour(i); setWarm(true); }} className={`size-9 rounded-full border-2 transition-transform hover:scale-110 ${colour === i ? "border-thread ring-4 ring-thread/30" : "border-paper/40"}`} style={{ background: c.hex }} />)}
      </div>
    </div>
  </div>;
}
