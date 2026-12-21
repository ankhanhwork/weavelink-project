"use client";
import { useEffect, useRef } from "react";
import { Frames, loadMesh, PhotoGarment } from "./photo-garment";
import { SpinController } from "./spin-controller";

// The "Make yours" garment: the real white photos turning on their 3D shape (see photo-garment.ts), dyed to the
// chosen colour, with the logo printed into the cloth. Drag to turn; it turns slowly on its own until touched.
export type Spot = { x: number; y: number; s: number };

export function Garment3D({ id, hex, logo, spot, stitch = false, label, onReady, onFail }: { id: string; hex: string; logo: HTMLImageElement | null; spot: Spot; stitch?: boolean; label: string; onReady?: () => void; onFail?: (why: "webgl" | "model") => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), view = useRef<PhotoGarment | null>(null), ctl = useRef<SpinController | null>(null);
  const cb = useRef({ onReady, onFail }); cb.current = { onReady, onFail };
  const frames = useRef<Frames | null>(null);

  // One WebGL view for the life of the studio, turned by the shared SpinController (same engine as the hero): it draws
  // only while on screen and only when something moved.
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const g = PhotoGarment.create(c); if (!g) { cb.current.onFail?.("webgl"); return; }
    view.current = g;
    const spin = new SpinController({
      speed: 16, resume: Infinity, // turns on its own until touched, then stays where the visitor left it
      draw: d => { g.setAngle(((d % 360) + 360) % 360); return g.render(); },
      ahead: (d, dir) => frames.current?.ahead(((d % 360) + 360) % 360, dir) ?? false,
      perPx: w => 300 / Math.max(w, 1),
    });
    ctl.current = spin;
    const detach = spin.attach(c);
    const ro = new ResizeObserver(() => { g.resize(c.clientWidth, c.clientHeight); spin.invalidate(); }); ro.observe(c);
    return () => { detach(); ro.disconnect(); g.dispose(); view.current = null; ctl.current = null; };
  }, []);

  // Garment: its white photos and shape. It arrives facing the visitor, so the logo they picked is the first thing seen.
  useEffect(() => {
    const g = view.current; if (!g) return;
    let live = true; const f = new Frames(`${id}-spin-v1/white`);
    f.onDecoded = () => ctl.current?.invalidate();
    void loadMesh(id).then(m => {
      if (!live) return;
      frames.current?.dispose(); frames.current = f;
      g.setGarment(f, m, { s: 1, cx: 360, cy: 360 }); g.setPrint(print.current); ctl.current?.set(0); cb.current.onReady?.();
      void f.fetchAll(0, () => live);
    }).catch(() => { if (live) cb.current.onFail?.("model"); });
    return () => { live = false; if (frames.current !== f) f.dispose(); };
  }, [id]);
  useEffect(() => () => { frames.current?.dispose(); frames.current = null; }, []);

  const print = useRef({ logo, x: spot.x, y: spot.y, size: spot.s, stitch }); print.current = { logo, x: spot.x, y: spot.y, size: spot.s, stitch };
  useEffect(() => { view.current?.setDye(hex.toUpperCase() === "#FFFFFF" ? null : hex); ctl.current?.invalidate(); }, [hex]);
  useEffect(() => { view.current?.setPrint(print.current); ctl.current?.invalidate(); }, [logo, spot, stitch]);

  return <canvas ref={canvas} role="img" aria-label={label} tabIndex={0}
    className="size-full cursor-grab touch-pan-y active:cursor-grabbing" />;
}
