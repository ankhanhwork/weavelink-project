"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { Lang } from "@weavelink/auth/language";
import { copy } from "./copy";
import type { Frames, PhotoGarment } from "./photo-garment";

// 360° outfit display. Each garment is 72 rendered photos (5° apart) with a matching mask, already used by the
// WeaveLink designer (/design-templates/*-spin-v1). Frames are cut out on a canvas so the garment floats on the hero.
// The sets were shot at different zooms and the jacket two frames early, so each is fitted to one box:
// s = scale, cx/cy = centre of its union mask over all 72 frames (720px frame), off = degrees to line up its side views
// (measured after reading reversed sets backwards).
// model = the garment's real 3D model (built by model_to_web.py), used instead of the photos: the white tee photos are
// overexposed, so its folds and edges were lost. poster = the model's front view, shown until the 3D view is ready.
const items = [
  { id: "tee-spin-v1", name: "T-shirt", s: 1.13, cx: 356, cy: 364, off: 0, model: { file: "tee-model", poster: "/garments-3d/tee-model-white.webp", s: 1.1, cx: 360, cy: 365 } },
  { id: "polo-spin-v1", name: "Polo", s: .94, cx: 358, cy: 362, off: 0 },
  { id: "shirt-office-spin-v1", name: "Office shirt", s: .9, cx: 360, cy: 368, off: 0 },
  { id: "jacket-single-spin-v1", name: "Work jacket", s: .94, cx: 356, cy: 366, off: 10 },
  { id: "ppe-vest-spin-v1", name: "Safety vest", s: 1, cx: 356, cy: 362, off: 0 },
  { id: "cap-baseball-spin-v1", name: "Cap", s: 1, cx: 362, cy: 354, off: 0 },
] as const;
const colours = [
  { id: "navy", name: "Navy", hex: "#1D2A4A", cloth: "#2A3C50" },
  { id: "white", name: "White", hex: "#F2F2F2", cloth: "#ffffff" },
  { id: "black", name: "Black", hex: "#151515", cloth: "#2F2F31" },
] as const;
// Close-ups of embroidery sewn at Dony (garment.dony.vn, used with Dony's permission). x/y in % of the stage, d = depth.
const chips = [
  { src: "/images/dony/emb-ben-thanh.webp", label: "Bến Thành Restaurant", x: -4, y: 8, d: 1.6, s: 26 },
  { src: "/images/dony/emb-laurel.webp", label: "Gold laurel crest", x: 78, y: 2, d: 1, s: 20 },
  { src: "/images/dony/emb-vietcombank.webp", label: "Vietcombank", x: 84, y: 58, d: 2, s: 24 },
  { src: "/images/dony/emb-chivago.webp", label: "Chivago", x: -8, y: 66, d: 1.2, s: 20 },
] as const;
const N = 72, S = 720;

// Some sets were filmed turning the other way (frames.json "direction": -1, e.g. the jacket and navy/black tee);
// their photos are read backwards so every garment turns the same way.
const dirs = new Map<string, Promise<number>>();
const direction = (key: string) => {
  let p = dirs.get(key);
  if (!p) { p = fetch(`/design-templates/${key}/frames.json`).then(r => r.json()).then((j: { direction?: number }) => j.direction === -1 ? -1 : 1).catch(() => 1); dirs.set(key, p); }
  return p;
};
const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.decoding = "async"; i.onload = () => ok(i); i.onerror = fail; i.src = src; });

export function OutfitDisplay({ lang }: { lang: Lang }) {
  const t = copy(lang).outfit;
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null), readout = useRef<HTMLSpanElement>(null), ring = useRef<SVGSVGElement>(null);
  const [item, setItem] = useState(0), [colour, setColour] = useState(1), [touched, setTouched] = useState(false), [warm, setWarm] = useState(false);
  const st = useRef({ angle: 0, deg: 0, frame: 0, key: "", item: 0, ready: 0, cache: new Map<string, HTMLCanvasElement>(), drag: null as null | { x: number; a: number; t: number; px: number }, vel: 0, seen: false });
  const [ready, setReady] = useState(false);
  // The photo-real 3D turn (photo-garment.ts) replaces the photo cross-fade, which jumped every 5°. three.js loads
  // after the first sign of a person; until then, and without WebGL, the 2D canvas below keeps working.
  const glCanvas = useRef<HTMLCanvasElement>(null), still = useRef<HTMLSpanElement>(null);
  const [gl, setGl] = useState<null | { g: PhotoGarment; mod: typeof import("./photo-garment") }>(null);
  const glOn = useRef({ g: null as PhotoGarment | null, shown: false, start: () => {} });
  // The 2D cross-fade is only the fallback: cutting its 72 frames is heavy and it is the old, jumpy turn, so it runs only
  // when WebGL is missing or failed. With WebGL the 2D canvas paints the first frame and nothing more.
  const [glFail, setGlFail] = useState(false), frames = useRef<Frames | null>(null);

  const frameKey = (k: number) => `${st.current.key}/${k}`;
  const cut = useCallback(async (key: string, k: number) => {
    const id = `${key}/${k}`, c = st.current.cache;
    if (c.has(id)) return c.get(id)!;
    const n = String((await direction(key)) === -1 ? (N - k) % N : k).padStart(2, "0"), [img, mask] = await Promise.all([load(`/design-templates/${key}/${n}.webp`), load(`/design-templates/${key}/m${n}.png`)]);
    const g = items.find(i => key.startsWith(i.id))!, off = document.createElement("canvas"); off.width = off.height = S;
    const x = off.getContext("2d", { willReadFrequently: true })!;
    x.setTransform(g.s, 0, 0, g.s, S / 2 - g.cx * g.s, S / 2 - g.cy * g.s);
    x.drawImage(mask, 0, 0, S, S); const m = x.getImageData(0, 0, S, S).data;
    x.clearRect(0, 0, S, S); x.drawImage(img, 0, 0, S, S);
    const p = x.getImageData(0, 0, S, S); for (let i = 3; i < p.data.length; i += 4) p.data[i] = m[i - 3];
    x.putImageData(p, 0, 0); c.set(id, off); return off;
  }, []);

  // Draws any angle, not only the 5° steps: the two nearest photos are blended, so turning looks continuous.
  const draw = useCallback((angle: number) => {
    const s = st.current; s.angle = ((angle % 360) + 360) % 360;
    const a0 = (s.angle + items[s.item].off + 360) % 360;
    const f = a0 / 5, k0 = Math.floor(f) % N, k1 = (k0 + 1) % N, t = f - Math.floor(f); s.frame = k0;
    const deg = Math.round(s.angle) % 360;
    // Only the ring turns: a CSS variable on the stage restyled everything in it on every frame, which made the turn stutter.
    if (ring.current) ring.current.style.transform = `rotateX(72deg) rotate(${-s.angle}deg)`;
    if (s.deg !== deg) {
      s.deg = deg;
      if (readout.current?.firstChild) readout.current.firstChild.nodeValue = `${String(deg).padStart(3, "0")}°`;
      canvas.current?.setAttribute("aria-valuenow", String(deg));
    }
    const g = glOn.current.g;
    if (g) {
      g.setAngle(a0);
      if (g.render() && !glOn.current.shown) {
        glOn.current.shown = true;
        if (glCanvas.current) glCanvas.current.style.opacity = "1";
        if (canvas.current) canvas.current.style.opacity = "0";
        if (still.current) still.current.style.opacity = "0";
      }
      return;
    }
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
    const s = st.current, key = `${items[item].id}/${colours[colour].id}`; s.key = key; s.item = item; let live = true;
    if (gl) {
      const it = items[item]; let f: Frames | null = null;
      setReady(false); frames.current = null;
      const photos = async () => {
        const own = f = new gl.mod.Frames(key); own.onDecoded = () => { if (live && gl.g.waiting) draw(s.angle); };
        const m = await gl.mod.loadMesh(gl.mod.meshName(it.id.replace("-spin-v1", ""), colours[colour].id)).catch(() => null);
        if (!live) return;
        gl.g.setGarment(own, m, { s: it.s, cx: it.cx, cy: it.cy }); gl.g.waiting = true; draw(s.angle); frames.current = own; setFetch(n => n + 1);
      };
      if ("model" in it) void gl.mod.loadMesh(it.model.file).then(m => { if (live) { gl.g.setModel(m, colours[colour].cloth, it.model); draw(s.angle); setReady(true); } }, () => { if (live) void photos(); });
      else void photos();
      return () => { live = false; f?.dispose(); frames.current = null; };
    }
    // Only the garment on show stays decoded: 72 cut frames are about 150 MB, so other sets are dropped.
    for (const id of s.cache.keys()) if (!id.startsWith(`${key}/`)) s.cache.delete(id);
    setReady(false);
    const it = items[item];
    if (!glFail && "model" in it && colours[colour].id === "white")
      void load(it.model.poster).then(img => {
        const ctx = canvas.current?.getContext("2d"); if (!ctx || s.key !== key || s.angle !== 0 || glOn.current.shown) return;
        ctx.clearRect(0, 0, S, S); ctx.drawImage(img, 0, 0, S, S);
      }, () => { if (live) draw(s.angle); });
    else { canvas.current?.getContext("2d")?.clearRect(0, 0, S, S); draw(s.angle); }
    // The turntable waits until every frame is cut, so it never stalls on a missing photo mid-turn.
    if (warm && glFail) void (async () => {
      for (let d = 1; d < N && live; d++) { try { await cut(key, (s.frame + d) % N); } catch { /* skip a missing frame */ } await new Promise(r => setTimeout(r, 8)); }
      if (live) setReady(true);
    })();
    return () => { live = false; };
  }, [item, colour, warm, cut, draw, gl, glFail]);
  // The whole turn (all 72 photos, a few MB) downloads only once the display is warm; the spin starts when it is in.
  const [fetchTick, setFetch] = useState(0);
  useEffect(() => {
    const f = frames.current; if (!warm || !f) return;
    let live = true;
    void f.fetchAll(st.current.frame, () => live).then(() => { if (live && frames.current === f) setReady(true); });
    return () => { live = false; };
  }, [warm, fetchTick]);
  // The 3D turn gets ready while the browser is idle, so it is in place before anyone touches the garment.
  useEffect(() => {
    const c = glCanvas.current; if (!c) return;
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) { setGlFail(true); return; }
    probe.getExtension("WEBGL_lose_context")?.loseContext();
    let live = true, started = false, ro: ResizeObserver | null = null, made: PhotoGarment | null = null;
    const start = () => {
      if (started) return; started = true;
      void import("./photo-garment").then(mod => {
        if (!live) return;
        made = mod.PhotoGarment.create(c); if (!made) { setGlFail(true); return; }
        const g = made; ro = new ResizeObserver(() => { g.resize(c.clientWidth, c.clientHeight); draw(st.current.angle); }); ro.observe(c);
        glOn.current.g = g; glOn.current.shown = false; setGl({ g, mod });
      }).catch(() => { if (live) setGlFail(true); });
    };
    glOn.current.start = start;
    const idle = typeof requestIdleCallback === "function" ? requestIdleCallback(start, { timeout: 2500 }) : window.setTimeout(start, 800);
    return () => {
      live = false; if (typeof cancelIdleCallback === "function") cancelIdleCallback(idle); else clearTimeout(idle);
      ro?.disconnect(); made?.dispose(); glOn.current = { g: null, shown: false, start: () => {} };
    };
  }, [draw]);
  useEffect(() => { if (warm) glOn.current.start(); }, [warm]);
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
    if (!warm || !ready || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const s = st.current, io = new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; });
    if (stage.current) io.observe(stage.current);
    let raf = 0, last = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, .05); last = now;
      if (s.seen && !s.drag) {
        if (Math.abs(s.vel) > .5) { s.vel *= Math.exp(-3.5 * dt); draw(s.angle + s.vel * dt); }
        else if (!touched) draw(s.angle + ("model" in items[s.item] ? 32 : 16) * dt); // photo garments at the "Make yours" speed
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [touched, warm, ready, draw]);

  const down = (e: PointerEvent<HTMLCanvasElement>) => { e.currentTarget.setPointerCapture(e.pointerId); st.current.drag = { x: e.clientX, a: st.current.angle, t: performance.now(), px: e.clientX }; st.current.vel = 0; setTouched(true); setWarm(true); };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = st.current.drag; if (!d) return;
    const k = 300 / e.currentTarget.clientWidth, now = performance.now();
    // Dragging right carries the front of the garment to the right, the way a hand turns a real one.
    st.current.vel = ((e.clientX - d.px) * k) / Math.max((now - d.t) / 1000, 1 / 120); d.px = e.clientX; d.t = now;
    draw(d.a + (e.clientX - d.x) * k);
  };
  const up = () => { const d = st.current.drag; st.current.drag = null; if (d && performance.now() - d.t > 80) st.current.vel = 0; };
  const key = (e: KeyboardEvent<HTMLCanvasElement>) => { const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 1, ArrowDown: -1 }[e.key]; if (step) { e.preventDefault(); setTouched(true); setWarm(true); draw(st.current.angle + step * (e.shiftKey ? 45 : 5)); } };
  const tilt = (e: PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); e.currentTarget.style.setProperty("--my", ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); };

  return <div className="flex flex-col items-center gap-5">
    <div ref={stage} onPointerMove={tilt} className="outfit relative aspect-square w-[min(90vw,40rem)] select-none">
      <span aria-hidden="true" className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_calc(50%+var(--mx,0)*20%)_calc(45%+var(--my,0)*20%),#3D4BFF66,transparent_62%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-[8%] bottom-[2%] h-[26%] [perspective:600px]">
        <div className="size-full rounded-full bg-[radial-gradient(closest-side,#FFF11040,#0000FE33_55%,transparent)] [transform:rotateX(72deg)]" />
        <svg ref={ring} viewBox="0 0 200 200" className="absolute inset-0 size-full will-change-transform [transform:rotateX(72deg)]"><circle cx="100" cy="100" r="96" fill="none" stroke="#FFF110" strokeWidth="1.2" strokeDasharray="2 6" /><circle cx="100" cy="100" r="80" fill="none" stroke="#ffffff40" strokeWidth=".8" /><path d="M100 4v12" stroke="#FFF110" strokeWidth="3" /></svg>
      </div>
      {/* A still contact shadow: a CSS drop-shadow on the canvas was re-blurred on every turned frame and made the spin stutter. */}
      <span ref={still} aria-hidden="true" className="absolute bottom-[5%] left-1/2 h-[7%] w-[44%] -translate-x-1/2 rounded-[50%] bg-black/70 blur-2xl transition-opacity duration-500" />
      <canvas ref={glCanvas} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 size-full opacity-0 transition-opacity duration-300" />
      <canvas ref={canvas} width={S} height={S} tabIndex={0} role="slider" aria-label={t.turn(t.garments[item])} aria-valuemin={0} aria-valuemax={355} aria-valuenow={0} aria-valuetext={`${t.garments[item]}, ${t.colours[colour]}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        className="relative z-10 size-full cursor-grab touch-pan-y active:cursor-grabbing" />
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
