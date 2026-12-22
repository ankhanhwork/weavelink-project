"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { Lang } from "@weavelink/auth/language";
import { copy } from "./copy";
import type { Frames, Mesh, PhotoGarment } from "./photo-garment";
import { SpinController } from "./spin-controller";

// 360° outfit display. Each garment is 72 rendered photos (5° apart) with a matching mask, already used by the
// WeaveLink designer (/design-templates/*-spin-v1). The photos are painted onto the garment's 3D shape
// (photo-garment.ts), which turns continuously; the shared SpinController owns the angle and the one animation loop.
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
const N = 72, S = 720, KEEP_SETS = 8;
// Degrees per second: the photo garments turn as slowly as in "Make yours", the 3D model twice as fast.
const speed = (s: { f: Frames | null } | null) => !mouse() ? 0 : s?.f ? 16 : 32;
// Computers turn on their own; phones turn by hand (a running WebGL loop costs battery), as before.
const mouse = () => typeof matchMedia === "function" && matchMedia("(hover: hover)").matches;
const norm = (d: number) => ((d % 360) + 360) % 360;
type Item = (typeof items)[number];
// f = null: drawn from its 3D model, in the colour `cloth`, without photos.
type Shown = { key: string; it: Item; cloth: string; f: Frames | null; mesh: Mesh | null | undefined };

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
  const canvas = useRef<HTMLCanvasElement>(null), glCanvas = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLSpanElement>(null), ring = useRef<SVGSVGElement>(null), still = useRef<HTMLSpanElement>(null);
  const [item, setItem] = useState(0), [colour, setColour] = useState(1), [touched, setTouched] = useState(false);
  // "wait": three.js not loaded yet (the 2D canvas shows the first photo); "on": the 3D turn; "off": no WebGL.
  const [noModel, setNoModel] = useState(false); // the 3D model did not load: use the photos
  const [mode, setMode] = useState<"wait" | "on" | "off">("wait");
  const eng = useRef({
    ctl: null as SpinController | null, g: null as PhotoGarment | null, mod: null as null | typeof import("./photo-garment"),
    sets: new Map<string, Frames>(), cur: null as Shown | null, next: null as Shown | null, shown: false, deg: -1,
    // 2D fallback (no WebGL): cut-out photos of the garment on show.
    key: `${items[0].id}/${colours[1].id}`, item: 0, cut: new Map<string, HTMLCanvasElement>(), cutting: new Set<string>(), flat: false,
  });

  // 2D fallback: one photo cut out with its mask, cached. Only used before three.js arrives and without WebGL.
  const cut = useCallback(async (key: string, k: number) => {
    const e = eng.current, id = `${key}/${k}`;
    if (e.cut.has(id) || e.cutting.has(id)) return; e.cutting.add(id);
    try {
      if (k === 0 && !e.flat && key === `${items[0].id}/white`) {
        const c = document.createElement("canvas"); c.width = c.height = S; c.getContext("2d")!.drawImage(await load(items[0].model.poster), 0, 0, S, S);
        if (e.key === key) e.cut.set(id, c); return;
      }
      const n = String((await direction(key)) === -1 ? (N - k) % N : k).padStart(2, "0"), [img, mask] = await Promise.all([load(`/design-templates/${key}/${n}.webp`), load(`/design-templates/${key}/m${n}.png`)]);
      const g = items.find(i => key.startsWith(i.id))!, off = document.createElement("canvas"); off.width = off.height = S;
      const x = off.getContext("2d", { willReadFrequently: true })!;
      x.setTransform(g.s, 0, 0, g.s, S / 2 - g.cx * g.s, S / 2 - g.cy * g.s);
      x.drawImage(mask, 0, 0, S, S); const m = x.getImageData(0, 0, S, S).data;
      x.clearRect(0, 0, S, S); x.drawImage(img, 0, 0, S, S);
      const p = x.getImageData(0, 0, S, S); for (let i = 3; i < p.data.length; i += 4) p.data[i] = m[i - 3];
      x.putImageData(p, 0, 0); if (e.key === key) e.cut.set(id, off);
    } catch { /* a missing photo: the nearest one stays */ } finally { e.cutting.delete(id); e.ctl?.invalidate(); }
  }, []);

  // Draws one angle (called by the SpinController, at most once per frame). The readout and the ring follow the angle
  // that is actually drawn; text and aria change only when the whole degree changes, so a frame touches no layout.
  const draw = useCallback((deg: number) => {
    const e = eng.current, a = norm(deg), whole = Math.round(a) % 360;
    if (ring.current) ring.current.style.transform = `rotateX(72deg) rotate(${(-a).toFixed(2)}deg)`;
    if (whole !== e.deg) {
      e.deg = whole;
      if (readout.current?.firstChild) readout.current.firstChild.nodeValue = `${String(whole).padStart(3, "0")}°`;
      canvas.current?.setAttribute("aria-valuenow", String(whole));
    }
    const g = e.g;
    if (g) {
      // A new garment or colour takes over only once its shape and the photos for this angle are ready, so the
      // display never goes blank or shows half a garment; until then the previous one keeps turning.
      const nx = e.next;
      if (nx && nx.mesh !== undefined && (!nx.f || nx.f.ready(norm(a + nx.it.off)))) {
        if (!nx.f && nx.mesh && "model" in nx.it) g.setModel(nx.mesh, nx.cloth, nx.it.model);
        else g.setGarment(nx.f, nx.mesh, { s: nx.it.s, cx: nx.it.cx, cy: nx.it.cy });
        if (e.cur && e.cur.f !== nx.f) e.cur.f?.release();
        e.cur = nx; e.next = null; e.ctl?.setSpeed(speed(nx));
      }
      if (!e.cur) return false;
      g.setAngle(norm(a + e.cur.it.off));
      if (!g.render()) return false;
      if (!e.shown) {
        e.shown = true;
        if (glCanvas.current) glCanvas.current.style.opacity = "1";
        if (canvas.current) canvas.current.style.opacity = "0";
        if (still.current) still.current.style.opacity = "0";
      }
      return true;
    }
    // 2D: the nearest photo, never two blended (a blend of two photos 5° apart shows a double image).
    const k = Math.round(norm(a + items[e.item].off) / 5) % N, img = e.cut.get(`${e.key}/${k}`), ctx = canvas.current?.getContext("2d");
    if (!img) { void cut(e.key, k); return false; }
    if (ctx) { ctx.clearRect(0, 0, S, S); ctx.drawImage(img, 0, 0); }
    return true;
  }, [cut]);

  // The auto-turn never outruns the photos: it eases to a stop until the next ones are decoded.
  const ahead = useCallback((deg: number, dir: number) => {
    const e = eng.current;
    if (e.g) return !!e.cur && (!e.cur.f || e.cur.f.ahead(norm(deg + e.cur.it.off), dir));
    if (mode !== "off") return false; // the 2D first photo waits for the 3D turn
    const k = Math.round(norm(deg + items[e.item].off) / 5) % N; let ok = true;
    for (let d = 0; d <= 3; d++) { const j = (k + d * (dir < 0 ? -1 : 1) + N) % N; if (!e.cut.has(`${e.key}/${j}`)) { ok = false; void cut(e.key, j); } }
    return ok;
  }, [mode, cut]);

  // One controller for the life of the display.
  const fns = useRef({ draw, ahead }); fns.current = { draw, ahead };
  useEffect(() => {
    const el = canvas.current; if (!el) return;
    const ctl = new SpinController({ speed: speed(null), draw: d => fns.current.draw(d), ahead: (d, dir) => fns.current.ahead(d, dir), onTouch: () => setTouched(true) });
    eng.current.ctl = ctl; const detach = ctl.attach(el);
    return () => { detach(); eng.current.ctl = null; };
  }, []);

  // three.js loads while the browser is idle, so it is in place before anyone touches the garment.
  useEffect(() => {
    const c = glCanvas.current; if (!c) return;
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) { setMode("off"); return; }
    probe.getExtension("WEBGL_lose_context")?.loseContext();
    let live = true, ro: ResizeObserver | null = null;
    const start = () => void import("./photo-garment").then(mod => {
      if (!live) return;
      const g = mod.PhotoGarment.create(c); if (!g) { setMode("off"); return; }
      const e = eng.current; e.g = g; e.mod = mod; e.shown = false;
      ro = new ResizeObserver(() => { g.resize(c.clientWidth, c.clientHeight); e.ctl?.invalidate(); }); ro.observe(c);
      setMode("on");
    }).catch(() => { if (live) setMode("off"); });
    const idle = typeof requestIdleCallback === "function" ? requestIdleCallback(start, { timeout: 2500 }) : window.setTimeout(start, 800);
    return () => {
      live = false; if (typeof cancelIdleCallback === "function") cancelIdleCallback(idle as number); else clearTimeout(idle as number);
      ro?.disconnect(); const e = eng.current; e.g?.dispose(); e.g = null; e.mod = null;
      for (const f of e.sets.values()) f.dispose(); e.sets.clear(); e.cur = e.next = null;
    };
  }, []);

  // The chosen garment and colour. With 3D they are prepared beside the one on show (see draw); in 2D the cut photos
  // of the old set are dropped (72 cut frames are about 150 MB).
  useEffect(() => {
    const e = eng.current, it = items[item], key = `${it.id}/${colours[colour].id}`;
    e.key = key; e.item = item; e.flat = mode === "off";
    for (const id of e.cut.keys()) if (!id.startsWith(`${key}/`)) e.cut.delete(id);
    const mod = e.mod; if (mode !== "on" || !mod) { e.ctl?.invalidate(); return; }
    let live = true;
    const frames = (k: string) => {
      let f = e.sets.get(k);
      if (!f) {
        f = new mod.Frames(k); e.sets.set(k, f);
        // Only a few sets stay downloaded (about 1.2 MB each); the oldest one not in use goes first.
        for (const [old, of] of e.sets) if (e.sets.size > KEEP_SETS && of !== e.cur?.f && old !== k) { of.dispose(); e.sets.delete(old); }
      }
      f.onDecoded = () => e.ctl?.invalidate();
      return f;
    };
    const model = "model" in it && !noModel ? it.model : null;
    const mine = model ? null : frames(key), next: Shown = { key, it, cloth: colours[colour].cloth, f: mine, mesh: undefined };
    if (e.cur?.key === key) e.next = null; else { if (e.next && e.next.f !== mine && e.next.f !== e.cur?.f) e.next.f?.release(); e.next = next; }
    const shape = (model ? mod.loadMesh(model.file) : mod.loadMesh(mod.meshName(it.id.replace("-spin-v1", ""), colours[colour].id))).catch(() => null)
      .then(m => { if (model && !m) { if (live) setNoModel(true); return; } next.mesh = m; e.ctl?.invalidate(); });
    e.ctl?.invalidate();
    // Every photo of this set is downloaded (from the current angle on), so turning never waits on the network; on a
    // phone only once it is touched. Then, on computers, the other garments in this colour, so switching is instant.
    if (!mouse() && !touched) return () => { live = false; };
    void (async () => {
      await shape; await mine?.fetchAll(Math.round(norm(e.ctl?.angle ?? 0) / 5) % N, () => live);
      if (!live || !matchMedia("(hover: hover)").matches) return;
      for (const o of items) {
        if (!live) return;
        if (o === it) continue;
        if ("model" in o && !noModel) { await mod.loadMesh(o.model.file).catch(() => null); continue; }
        await new Promise(r => typeof requestIdleCallback === "function" ? requestIdleCallback(r, { timeout: 3000 }) : setTimeout(r, 300));
        const ok = `${o.id}/${colours[colour].id}`;
        await Promise.all([frames(ok).fetchAll(0, () => live), mod.loadMesh(mod.meshName(o.id.replace("-spin-v1", ""), colours[colour].id)).catch(() => null)]);
      }
    })();
    return () => { live = false; };
  }, [item, colour, mode, touched, noModel]);

  const tilt = (e: PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); e.currentTarget.style.setProperty("--my", ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); };

  return <div className="flex flex-col items-center gap-5">
    <div ref={stage} onPointerMove={tilt} className="outfit relative aspect-square w-[min(90vw,40rem)] select-none">
      <span aria-hidden="true" className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_calc(50%+var(--mx,0)*20%)_calc(45%+var(--my,0)*20%),#3D4BFF66,transparent_62%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-[8%] bottom-[2%] h-[26%] [perspective:600px]">
        <div className="size-full rounded-full bg-[radial-gradient(closest-side,#FFF11040,#0000FE33_55%,transparent)] [transform:rotateX(72deg)]" />
        <svg ref={ring} viewBox="0 0 200 200" className="absolute inset-0 size-full" style={{ transform: "rotateX(72deg)" }}><circle cx="100" cy="100" r="96" fill="none" stroke="#FFF110" strokeWidth="1.2" strokeDasharray="2 6" /><circle cx="100" cy="100" r="80" fill="none" stroke="#ffffff40" strokeWidth=".8" /><path d="M100 4v12" stroke="#FFF110" strokeWidth="3" /></svg>
      </div>
      {/* A still contact shadow: a CSS drop-shadow on the canvas was re-blurred on every turned frame and made the spin stutter. */}
      <span ref={still} aria-hidden="true" className="absolute bottom-[5%] left-1/2 h-[7%] w-[44%] -translate-x-1/2 rounded-[50%] bg-black/70 blur-2xl transition-opacity duration-500" />
      <canvas ref={glCanvas} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 size-full opacity-0 transition-opacity duration-300" />
      <canvas ref={canvas} width={S} height={S} tabIndex={0} role="slider" aria-label={t.turn(t.garments[item])} aria-valuemin={0} aria-valuemax={359} aria-valuenow={0} aria-valuetext={`${t.garments[item]}, ${t.colours[colour]}`}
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
        {items.map((g, i) => <button key={g.id} type="button" role="radio" aria-checked={item === i} onClick={() => setItem(i)} className={`min-h-10 rounded-full border px-4 text-sm font-bold transition-[transform,background-color,color,border-color] hover:-translate-y-0.5 ${item === i ? "border-thread bg-thread text-ink" : "border-paper/25 text-paper hover:border-thread"}`}>{t.garments[i]}</button>)}
      </div>
      <div role="radiogroup" aria-label={t.colour} className="flex items-center gap-3">
        {colours.map((c, i) => <button key={c.id} type="button" role="radio" aria-checked={colour === i} aria-label={t.colours[i]} onClick={() => setColour(i)} className={`size-9 rounded-full border-2 transition-transform hover:scale-110 ${colour === i ? "border-thread ring-4 ring-thread/30" : "border-paper/40"}`} style={{ background: c.hex }} />)}
      </div>
    </div>
  </div>;
}
