"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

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

export function OutfitDisplay() {
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null), readout = useRef<HTMLSpanElement>(null);
  const [item, setItem] = useState(0), [colour, setColour] = useState(1), [touched, setTouched] = useState(false), [warm, setWarm] = useState(false);
  const st = useRef({ frame: 0, key: "", cache: new Map<string, HTMLCanvasElement>(), drag: null as null | { x: number; f: number }, seen: false });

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

  const draw = useCallback((k: number) => {
    const s = st.current; s.frame = ((k % N) + N) % N;
    const deg = s.frame * 5;
    stage.current?.style.setProperty("--deg", String(deg));
    if (readout.current) readout.current.textContent = `${String(deg).padStart(3, "0")}°`;
    canvas.current?.setAttribute("aria-valuenow", String(deg));
    const ready = s.cache.get(frameKey(s.frame));
    const paint = (f: HTMLCanvasElement) => { const ctx = canvas.current?.getContext("2d"); if (!ctx) return; ctx.clearRect(0, 0, S, S); ctx.drawImage(f, 0, 0); };
    if (ready) paint(ready);
    else { const key = s.key, f = s.frame; void cut(key, f).then(c => { if (s.key === key && s.frame === f) paint(c); }).catch(() => {}); }
  }, [cut]);

  // Show the current angle at once. The other 71 angles load only once the display is "warm": on the first touch,
  // or on mouse devices at the first mouse move or wheel, so they never compete with the first paint.
  useEffect(() => {
    const s = st.current, key = `${items[item].id}/${colours[colour].id}`; s.key = key; let live = true;
    draw(s.frame);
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

  // Slow turntable spin (mouse devices) while the visitor has not touched it and the stage is on screen.
  useEffect(() => {
    if (touched || !warm || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { st.current.seen = e.isIntersecting; });
    if (stage.current) io.observe(stage.current);
    const t = setInterval(() => { if (st.current.seen && !st.current.drag) draw(st.current.frame + 1); }, 110);
    return () => { clearInterval(t); io.disconnect(); };
  }, [touched, warm, draw]);

  const down = (e: PointerEvent<HTMLCanvasElement>) => { e.currentTarget.setPointerCapture(e.pointerId); st.current.drag = { x: e.clientX, f: st.current.frame }; setTouched(true); setWarm(true); };
  const move = (e: PointerEvent<HTMLCanvasElement>) => { const d = st.current.drag; if (d) draw(d.f - Math.round((e.clientX - d.x) / (e.currentTarget.clientWidth / 60))); };
  const up = () => { st.current.drag = null; };
  const key = (e: KeyboardEvent<HTMLCanvasElement>) => { const step = { ArrowLeft: 1, ArrowRight: -1, ArrowUp: 1, ArrowDown: -1 }[e.key]; if (step) { e.preventDefault(); setTouched(true); setWarm(true); draw(st.current.frame + step * (e.shiftKey ? 9 : 1)); } };
  const tilt = (e: PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); e.currentTarget.style.setProperty("--my", ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); };

  return <div className="flex flex-col items-center gap-5">
    <div ref={stage} onPointerMove={tilt} className="outfit relative aspect-square w-[min(90vw,40rem)] select-none">
      <span aria-hidden="true" className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_calc(50%+var(--mx,0)*20%)_calc(45%+var(--my,0)*20%),#3D4BFF66,transparent_62%)]" />
      <div aria-hidden="true" className="absolute inset-x-[8%] bottom-[2%] h-[26%] [perspective:600px]">
        <div className="size-full rounded-full bg-[radial-gradient(closest-side,#FFF11040,#0000FE33_55%,transparent)] [transform:rotateX(72deg)]" />
        <svg viewBox="0 0 200 200" className="absolute inset-0 size-full [transform:rotateX(72deg)_rotate(calc(var(--deg,0)*-1deg))]"><circle cx="100" cy="100" r="96" fill="none" stroke="#FFF110" strokeWidth="1.2" strokeDasharray="2 6" /><circle cx="100" cy="100" r="80" fill="none" stroke="#ffffff40" strokeWidth=".8" /><path d="M100 4v12" stroke="#FFF110" strokeWidth="3" /></svg>
      </div>
      <canvas ref={canvas} width={S} height={S} tabIndex={0} role="slider" aria-label={`Turn the ${items[item].name.toLowerCase()}: drag or use the arrow keys`} aria-valuemin={0} aria-valuemax={355} aria-valuenow={0} aria-valuetext={`${items[item].name}, ${colours[colour].name}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        className="relative z-10 size-full cursor-grab touch-pan-y drop-shadow-[0_40px_50px_#000000aa] active:cursor-grabbing" />
      {chips.map(c => <figure key={c.src} className="chip group absolute z-20 [transform:translate3d(calc(var(--mx,0)*var(--d)*-18px),calc(var(--my,0)*var(--d)*-18px),0)]" style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.s}%`, "--d": c.d } as CSSProperties}>
        <div className="float overflow-hidden rounded-2xl border border-paper/25 shadow-[0_20px_40px_-12px_#000000cc] transition-[transform,box-shadow] duration-500 group-hover:scale-110 group-hover:shadow-[0_0_0_2px_#FFF110,0_0_40px_#FFF11066]" style={{ animationDelay: `${c.d * -1.7}s` }}>
          <img src={c.src} alt={`Embroidery sewn at Dony: ${c.label}`} width="600" height="600" loading="lazy" decoding="async" className="aspect-square h-auto w-full object-cover" />
        </div>
        <figcaption className="pointer-events-none mt-2 text-center text-[11px] font-bold tracking-wide text-paper/0 transition-colors group-hover:text-thread">{c.label}</figcaption>
      </figure>)}
      <p aria-hidden="true" className="absolute top-[4%] left-1/2 z-20 -translate-x-1/2 rounded-full border border-paper/20 bg-abyss/60 px-3 py-1 font-mono text-xs text-thread backdrop-blur"><span ref={readout}>000°</span></p>
      {!touched && <p aria-hidden="true" className="hint absolute bottom-[14%] left-1/2 z-20 -translate-x-1/2 rounded-full bg-paper px-4 py-2 text-xs font-bold whitespace-nowrap text-ink shadow-lg">⟲ Drag to turn 360°</p>}
    </div>
    <div className="flex flex-col items-center gap-3">
      <div role="radiogroup" aria-label="Garment" className="flex flex-wrap justify-center gap-2">
        {items.map((g, i) => <button key={g.id} type="button" role="radio" aria-checked={item === i} onClick={() => { setItem(i); setWarm(true); }} className={`min-h-10 rounded-full border px-4 text-sm font-bold transition-[transform,background-color,color,border-color] hover:-translate-y-0.5 ${item === i ? "border-thread bg-thread text-ink" : "border-paper/25 text-paper hover:border-thread"}`}>{g.name}</button>)}
      </div>
      <div role="radiogroup" aria-label="Colour" className="flex items-center gap-3">
        {colours.map((c, i) => <button key={c.id} type="button" role="radio" aria-checked={colour === i} aria-label={c.name} onClick={() => { setColour(i); setWarm(true); }} className={`size-9 rounded-full border-2 transition-transform hover:scale-110 ${colour === i ? "border-thread ring-4 ring-thread/30" : "border-paper/40"}`} style={{ background: c.hex }} />)}
      </div>
    </div>
  </div>;
}
