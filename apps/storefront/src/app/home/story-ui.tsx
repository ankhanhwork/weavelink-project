"use client";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type MouseEvent, type PointerEvent } from "react";
import type { Lang } from "@weavelink/auth/language";
import { copy } from "./copy";
import dynamic from "next/dynamic";

// "Make yours" studio. The garments are the real front photos used by the WeaveLink designer
// (/design-templates/*-spin-v1/white/00.webp + mask). Fabric colour is dyed onto the photo's own shading, and a logo is
// stitched on at the garment's logo spot. A visitor's own logo never leaves the device (object URL only).
const S = 720;
// three.js is about 600 KB: it loads only when the studio is near the screen (the layer mounts on `near`).
const Garment3D = dynamic(() => import("./garment-3d").then(m => m.Garment3D), { ssr: false });
type Spot = { name: string; x: number; y: number; s: number };
const products: { id: string; name: string; spots: Spot[] }[] = [
  { id: "sport-top", name: "T-shirt", spots: [{ name: "Chest", x: 452, y: 250, s: 84 }, { name: "Centre", x: 360, y: 300, s: 150 }] },
  { id: "polo", name: "Polo", spots: [{ name: "Chest", x: 455, y: 262, s: 80 }, { name: "Centre", x: 360, y: 330, s: 130 }] },
  { id: "shirt-office", name: "Office shirt", spots: [{ name: "Chest", x: 445, y: 240, s: 70 }] },
  { id: "ppe-top", name: "Work shirt", spots: [{ name: "Pocket", x: 473, y: 300, s: 64 }] },
  { id: "jacket-single", name: "Work jacket", spots: [{ name: "Chest", x: 455, y: 262, s: 78 }] },
  { id: "jacket-windbreaker", name: "Windbreaker", spots: [{ name: "Chest", x: 452, y: 262, s: 72 }] },
  { id: "ppe-vest", name: "Safety vest", spots: [{ name: "Pocket", x: 455, y: 286, s: 62 }] },
  { id: "apron", name: "Apron", spots: [{ name: "Bib", x: 356, y: 230, s: 118 }] },
  { id: "cap-baseball", name: "Cap", spots: [{ name: "Front", x: 360, y: 285, s: 118 }] },
];
const colours = [
  { name: "Dony blue", hex: "#1F2BFF" }, { name: "Navy", hex: "#1D2A4A" }, { name: "Black", hex: "#262626" }, { name: "White", hex: "#FFFFFF" },
  { name: "Red", hex: "#C8102E" }, { name: "Thread yellow", hex: "#FFE81A" }, { name: "Forest", hex: "#1F5A3A" }, { name: "Grey", hex: "#8A8F98" },
];
const ease = "cubic-bezier(.16,1,.3,1)";
const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });

type Base = { cut: HTMLCanvasElement; shade: HTMLCanvasElement; shine: HTMLCanvasElement };
/** Cuts the white garment out with its mask and builds a stretched shading map, so any dye keeps the folds. */
async function prepare(id: string): Promise<Base> {
  const [img, mask] = await Promise.all([load(`/design-templates/${id}-spin-v1/white/00.webp`), load(`/design-templates/${id}-spin-v1/white/m00.png`)]);
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = S; return c; };
  const cut = mk(), shade = mk(), shine = mk(), x = cut.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(mask, 0, 0, S, S); const m = x.getImageData(0, 0, S, S).data;
  x.clearRect(0, 0, S, S); x.drawImage(img, 0, 0, S, S);
  const p = x.getImageData(0, 0, S, S), d = p.data, lum: number[] = [];
  for (let i = 0; i < d.length; i += 4) { d[i + 3] = m[i]; if (m[i] > 200) lum.push(.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]); }
  x.putImageData(p, 0, 0);
  lum.sort((a, b) => a - b);
  const q = (f: number) => lum[Math.floor(f * (lum.length - 1))] ?? 0, lo = q(.03), hi = q(.97), hl = q(.85);
  const sp = new ImageData(S, S), hp = new ImageData(S, S);
  for (let i = 0; i < d.length; i += 4) {
    const l = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2], t = Math.min(1, Math.max(0, (l - lo) / Math.max(hi - lo, 1)));
    const v = Math.round(255 * (.32 + .68 * t)); sp.data[i] = sp.data[i + 1] = sp.data[i + 2] = v; sp.data[i + 3] = d[i + 3];
    const h = Math.min(1, Math.max(0, (l - hl) / Math.max(255 - hl, 1))); hp.data[i] = hp.data[i + 1] = hp.data[i + 2] = 255; hp.data[i + 3] = Math.round(d[i + 3] * h * h);
  }
  shade.getContext("2d")!.putImageData(sp, 0, 0); shine.getContext("2d")!.putImageData(hp, 0, 0);
  return { cut, shade, shine };
}
function dye(target: HTMLCanvasElement, b: Base, hex: string) {
  const x = target.getContext("2d")!; x.clearRect(0, 0, S, S);
  if (hex === "#FFFFFF") { x.drawImage(b.cut, 0, 0); return; }
  x.drawImage(b.shade, 0, 0);
  x.globalCompositeOperation = "multiply"; x.fillStyle = hex; x.fillRect(0, 0, S, S);
  x.globalCompositeOperation = "destination-in"; x.drawImage(b.shade, 0, 0);
  x.globalCompositeOperation = "screen"; x.globalAlpha = .28; x.drawImage(b.shine, 0, 0);
  x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
}
/** Draws the logo at the spot with a fine thread texture and a raised edge, like embroidery. */
function stitch(target: HTMLCanvasElement, logo: HTMLImageElement | null, spot: Spot) {
  const x = target.getContext("2d")!; x.clearRect(0, 0, S, S);
  if (!logo) return;
  const r = Math.min(spot.s / logo.naturalWidth, spot.s / logo.naturalHeight), w = logo.naturalWidth * r, h = logo.naturalHeight * r, l = spot.x - w / 2, t = spot.y - h / 2;
  x.save(); x.shadowColor = "#00000066"; x.shadowBlur = 3; x.shadowOffsetY = 1.5; x.drawImage(logo, l, t, w, h); x.restore();
  x.globalCompositeOperation = "source-atop"; x.strokeStyle = "#00000014"; x.lineWidth = 1;
  for (let k = -h; k < w; k += 3) { x.beginPath(); x.moveTo(l + k, t + h); x.lineTo(l + k + h, t); x.stroke(); }
  x.globalCompositeOperation = "source-over";
}

export function UniformStudio({ lang }: { lang: Lang }) {
  const t = copy(lang).studio;
  const live = useRef<HTMLCanvasElement>(null), next = useRef<HTMLCanvasElement>(null), mark = useRef<HTMLCanvasElement>(null), seam = useRef<HTMLSpanElement>(null), stage = useRef<HTMLDivElement>(null), ring = useRef<SVGCircleElement>(null);
  const [three, setThree] = useState<"loading" | "ready" | "missing" | "off">("loading"), [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [near, setNear] = useState(false), [prod, setProd] = useState(0), [col, setCol] = useState(0), [logo, setLogo] = useState<"dony" | "own" | "none">("dony"), [spot, setSpot] = useState(0), [ownName, setOwnName] = useState("");
  const st = useRef({ bases: new Map<string, Base>(), logos: new Map<string, HTMLImageElement>(), shown: { prod: -1, col: -1 }, origin: { x: 50, y: 50 }, ownUrl: "", busy: Promise.resolve() });
  const base = useCallback(async (i: number) => { const id = products[i].id, m = st.current.bases; if (!m.has(id)) m.set(id, await prepare(id)); return m.get(id)!; }, []);

  // The dyeing reads every pixel of a 720px photo, so the studio only wakes up when it is about to scroll into view.
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "600px 0px" });
    io.observe(el); return () => io.disconnect();
  }, []);

  // Garment or colour change: paint the new state on the top canvas and reveal it, then keep it as the live canvas.
  useEffect(() => {
    const s = st.current, a = live.current, b = next.current; if (!near || !a || !b) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    s.busy = s.busy.then(async () => {
      const bs = await base(prod);
      if (s.shown.prod === -1 || reduce) { dye(a, bs, colours[col].hex); s.shown = { prod, col }; return; }
      if (s.shown.prod === prod && s.shown.col === col) return;
      dye(b, bs, colours[col].hex);
      const product = s.shown.prod !== prod; s.shown = { prod, col };
      let run: Animation;
      if (product) {
        a.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-5%) scale(.92)", opacity: 0 }], { duration: 520, easing: "cubic-bezier(.7,0,.84,0)", fill: "forwards" });
        run = b.animate([{ clipPath: "inset(100% 0 0 0)", transform: "translateY(6%)" }, { clipPath: "inset(0 0 0 0)", transform: "none" }], { duration: 900, easing: ease, delay: 160 });
        seam.current?.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-100cqh)", opacity: 0 }], { duration: 900, easing: ease, delay: 160 });
      } else {
        const { x, y } = s.origin;
        run = b.animate([{ clipPath: `circle(0% at ${x}% ${y}%)` }, { clipPath: `circle(150% at ${x}% ${y}%)` }], { duration: 1100, easing: ease });
      }
      b.style.visibility = "visible";
      await run.finished.catch(() => {});
      const x = a.getContext("2d")!; x.clearRect(0, 0, S, S); x.drawImage(b, 0, 0);
      a.getAnimations().forEach(k => k.cancel()); b.style.visibility = "hidden";
    });
  }, [near, prod, col, base]);

  // Logo: stitched in left to right, row by row, with a dashed ring drawn round it.
  useEffect(() => {
    const c = mark.current; if (!near || !c) return; let dead = false;
    const sp = products[prod].spots[Math.min(spot, products[prod].spots.length - 1)];
    const src = logo === "dony" ? "/brand/dony-mark.png" : logo === "own" ? st.current.ownUrl : "";
    void (async () => {
      const m = st.current.logos; let img: HTMLImageElement | null = null;
      if (src) { if (!m.has(src)) m.set(src, await load(src)); img = m.get(src)!; }
      if (dead) return;
      setLogoImg(img);
      stitch(c, img, sp);
      if (!img || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const l = (sp.x - sp.s / 2) / S * 100, r = 100 - (sp.x + sp.s / 2) / S * 100;
      c.animate([{ clipPath: `inset(0 ${100 - l}% 0 ${l}%)` }, { clipPath: `inset(0 ${r}% 0 ${l}%)` }], { duration: 1100, easing: "steps(16, end)", delay: 250 });
      const g = ring.current; if (g) { g.setAttribute("cx", String(sp.x)); g.setAttribute("cy", String(sp.y)); g.setAttribute("r", String(sp.s * .78)); g.animate([{ strokeDashoffset: 600, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, offset: .7 }, { strokeDashoffset: 0, opacity: 0 }], { duration: 1600, easing: ease }); }
    })().catch(() => {});
    return () => { dead = true; };
  }, [near, logo, spot, prod, ownName]);
  useEffect(() => () => { if (st.current.ownUrl) URL.revokeObjectURL(st.current.ownUrl); }, []);

  const pickColour = (i: number, e: MouseEvent<HTMLButtonElement>) => {
    const r = stage.current?.getBoundingClientRect(), b = e.currentTarget.getBoundingClientRect();
    if (r) st.current.origin = { x: Math.min(100, Math.max(0, ((b.left + b.width / 2 - r.left) / r.width) * 100)), y: Math.min(100, Math.max(0, ((b.top + b.height / 2 - r.top) / r.height) * 100)) };
    setCol(i);
  };
  const upload = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f || !f.type.startsWith("image/")) return;
    if (st.current.ownUrl) URL.revokeObjectURL(st.current.ownUrl);
    st.current.ownUrl = URL.createObjectURL(f); setOwnName(f.name); setLogo("own");
  };
  const tilt = (e: PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--rx", (((e.clientY - r.top) / r.height - .5) * -8).toFixed(2) + "deg"); e.currentTarget.style.setProperty("--ry", (((e.clientX - r.left) / r.width - .5) * 10).toFixed(2) + "deg"); };
  const flat = (e: PointerEvent<HTMLDivElement>) => { e.currentTarget.style.setProperty("--rx", "0deg"); e.currentTarget.style.setProperty("--ry", "0deg"); };

  const spots = products[prod].spots, sp = spots[Math.min(spot, spots.length - 1)];
  const chip = (on: boolean) => `min-h-10 rounded-full border px-4 text-sm font-bold transition-[transform,background-color,color,border-color] duration-300 hover:-translate-y-0.5 ${on ? "border-thread bg-thread text-ink" : "border-paper/25 text-paper hover:border-thread"}`;
  const pName = t.garments[prod], cName = t.colours[col], spName = t.spots[sp.name] ?? sp.name;
  const summary = t.summary(pName, cName, logo === "none" ? null : logo === "dony" ? t.donyShort : t.yoursShort, spName);

  return <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_1fr]">
    <div ref={stage} onPointerMove={three === "ready" ? undefined : tilt} onPointerLeave={flat} className="studio relative mx-auto aspect-square w-full max-w-[34rem] [perspective:900px]">
      <div aria-hidden="true" className="absolute inset-[4%] rounded-full bg-[radial-gradient(closest-side,#3D4BFF55,transparent_70%)]" />
      {/* The photo studio stays underneath: it is the poster while the 3D garment loads, and the fallback without WebGL. */}
      <div className={`studio-card relative size-full [container-type:size] transition-opacity duration-700 ${three === "ready" ? "pointer-events-none opacity-0" : ""}`}>
        <canvas ref={live} width={S} height={S} role="img" aria-label={`${t.preview}: ${summary}`} className="absolute inset-0 size-full drop-shadow-[0_40px_40px_#000000aa]" />
        <canvas ref={next} width={S} height={S} aria-hidden="true" className="invisible absolute inset-0 size-full drop-shadow-[0_40px_40px_#000000aa]" />
        <canvas ref={mark} width={S} height={S} aria-hidden="true" className="absolute inset-0 size-full" />
        <svg viewBox={`0 0 ${S} ${S}`} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full"><circle ref={ring} cx="0" cy="0" r="0" fill="none" stroke="#FFF110" strokeWidth="3" strokeDasharray="8 7" pathLength={600} opacity="0" /></svg>
        <span ref={seam} aria-hidden="true" className="pointer-events-none absolute inset-x-[8%] bottom-0 h-[3px] rounded-full bg-thread opacity-0 shadow-[0_0_18px_#FFF110,0_0_40px_#FFF110]" />
      </div>
      {near && three !== "off" && <div className={`absolute inset-0 transition-opacity duration-700 ${three === "ready" ? "opacity-100" : "opacity-0"}`}>
        <Garment3D id={products[prod].id} hex={colours[col].hex} logo={logo === "none" ? null : logoImg} spot={sp} label={`${t.preview}: ${summary}`} onReady={() => setThree("ready")} onFail={why => setThree(why === "webgl" ? "off" : "missing")} />
      </div>}
      <p aria-hidden="true" className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full border border-paper/20 bg-abyss/70 px-4 py-1.5 font-mono text-xs whitespace-nowrap text-thread backdrop-blur">{pName} · {cName}{logo !== "none" && ` · ${spName}`}</p>
    </div>

    <div className="flex flex-col gap-6">
      <div>
        <p id="studio-garment" className="mb-3 text-xs font-extrabold tracking-[.18em] text-thread uppercase">{t.garment}</p>
        <div role="radiogroup" aria-labelledby="studio-garment" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {products.map((g, i) => <button key={g.id} type="button" role="radio" aria-checked={prod === i} onClick={() => { setProd(i); setSpot(0); setThree(v => v === "missing" ? "loading" : v); }} className={`group flex flex-col items-center gap-1 rounded-2xl border p-2 text-xs font-bold transition-[transform,border-color,background-color] duration-300 hover:-translate-y-1 ${prod === i ? "border-thread bg-paper/10 text-thread" : "border-paper/15 text-paper/85 hover:border-paper/40"}`}>
            <img src={`/design-templates/${g.id}-spin-v1/white/00.webp`} alt="" width="720" height="720" loading="lazy" decoding="async" className="aspect-square h-auto w-full rounded-xl bg-[#c9d1d8] object-cover transition-transform duration-500 group-hover:scale-105" /><span className="flex min-h-[2.5em] items-center text-center leading-tight">{t.garments[i]}</span>
          </button>)}
        </div>
      </div>
      <div>
        <p id="studio-colour" className="mb-3 text-xs font-extrabold tracking-[.18em] text-thread uppercase">{t.colour} <span className="ml-2 font-bold tracking-normal text-paper normal-case">{cName}</span></p>
        <div role="radiogroup" aria-labelledby="studio-colour" className="flex flex-wrap gap-3">
          {colours.map((k, i) => <button key={k.name} type="button" role="radio" aria-checked={col === i} aria-label={t.colours[i]} onClick={e => pickColour(i, e)} className={`size-10 rounded-full border-2 transition-transform duration-300 hover:scale-110 ${col === i ? "scale-110 border-thread ring-4 ring-thread/30" : "border-paper/40"}`} style={{ background: k.hex }} />)}
        </div>
      </div>
      <div>
        <p id="studio-logo" className="mb-3 text-xs font-extrabold tracking-[.18em] text-thread uppercase">{t.logo}</p>
        <div role="radiogroup" aria-labelledby="studio-logo" className="flex flex-wrap gap-2">
          <button type="button" role="radio" aria-checked={logo === "dony"} onClick={() => setLogo("dony")} className={chip(logo === "dony")}>{t.dony}</button>
          <label className={`${chip(logo === "own")} inline-flex cursor-pointer items-center has-focus-visible:outline-3 has-focus-visible:outline-thread`}>{ownName ? t.yours : t.upload}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={upload} className="sr-only" /></label>
          <button type="button" role="radio" aria-checked={logo === "none"} onClick={() => setLogo("none")} className={chip(logo === "none")}>{t.none}</button>
        </div>
        {spots.length > 1 && logo !== "none" && <div role="radiogroup" aria-label={t.position} className="mt-3 flex gap-2">
          {spots.map((s, i) => <button key={s.name} type="button" role="radio" aria-checked={spot === i} onClick={() => setSpot(i)} className={chip(spot === i)}>{t.spots[s.name] ?? s.name}</button>)}
        </div>}
        <p className="mt-2 text-xs text-paper/70">{t.privacy}</p>
      </div>
    </div>
  </div>;
}
