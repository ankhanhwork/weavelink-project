"use client";
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { Frames, loadMesh, PhotoGarment } from "./photo-garment";

// The "Make yours" garment: the real white photos turning on their 3D shape (see photo-garment.ts), dyed to the
// chosen colour, with the logo printed into the cloth. Drag to turn; it turns slowly on its own until touched.
export type Spot = { x: number; y: number; s: number };

export function Garment3D({ id, hex, logo, spot, stitch = false, label, onReady, onFail }: { id: string; hex: string; logo: HTMLImageElement | null; spot: Spot; stitch?: boolean; label: string; onReady?: () => void; onFail?: (why: "webgl" | "model") => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), view = useRef<PhotoGarment | null>(null);
  const st = useRef({ angle: 0, vel: 0, touched: false, drag: null as null | { x: number; a: number; px: number; t: number }, dirty: true });
  const cb = useRef({ onReady, onFail }); cb.current = { onReady, onFail };

  // One WebGL view for the life of the studio; it draws only while on screen and only when something moved.
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const g = PhotoGarment.create(c); if (!g) { cb.current.onFail?.("webgl"); return; }
    view.current = g;
    const s = st.current, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ro = new ResizeObserver(() => { g.resize(c.clientWidth, c.clientHeight); s.dirty = true; }); ro.observe(c);
    let seen = false, raf = 0, last = 0;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(c);
    const tick = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, .05); last = now;
      if (seen) {
        if (!s.drag && Math.abs(s.vel) > .5) { s.vel *= Math.exp(-3.5 * dt); s.angle += s.vel * dt; s.dirty = true; }
        else if (!s.drag && !s.touched && !reduce) { s.angle += 16 * dt; s.dirty = true; }
        if (s.dirty) { g.setAngle(s.angle); if (g.render()) s.dirty = false; }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); g.dispose(); view.current = null; };
  }, []);

  // Garment: its white photos and shape. It arrives facing the visitor, so the logo they picked is the first thing seen.
  useEffect(() => {
    const g = view.current; if (!g) return;
    let live = true; const frames = new Frames(`${id}-spin-v1/white`), s = st.current;
    frames.onDecoded = () => { s.dirty = true; };
    s.angle = 0; s.vel = 0;
    void loadMesh(id).then(m => {
      if (!live) return;
      g.setGarment(frames, m, { s: 1, cx: 360, cy: 360 }); g.setPrint(print.current); s.dirty = true; cb.current.onReady?.();
      void frames.fetchAll(0, () => live);
    }).catch(() => { if (live) cb.current.onFail?.("model"); });
    return () => { live = false; frames.dispose(); };
  }, [id]);

  const print = useRef({ logo, x: spot.x, y: spot.y, size: spot.s, stitch }); print.current = { logo, x: spot.x, y: spot.y, size: spot.s, stitch };
  useEffect(() => { view.current?.setDye(hex.toUpperCase() === "#FFFFFF" ? null : hex); st.current.dirty = true; }, [hex]);
  useEffect(() => { view.current?.setPrint(print.current); st.current.dirty = true; }, [logo, spot, stitch]);

  const down = (e: PointerEvent<HTMLCanvasElement>) => { e.currentTarget.setPointerCapture(e.pointerId); const s = st.current; s.drag = { x: e.clientX, a: s.angle, px: e.clientX, t: performance.now() }; s.vel = 0; s.touched = true; };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const s = st.current, d = s.drag; if (!d) return;
    const k = 300 / e.currentTarget.clientWidth, now = performance.now();
    // Dragging right carries the front to the right, the way a hand turns a real garment.
    s.vel = ((e.clientX - d.px) * k) / Math.max((now - d.t) / 1000, 1 / 120); d.px = e.clientX; d.t = now;
    s.angle = d.a + (e.clientX - d.x) * k; s.dirty = true;
  };
  const up = () => { const s = st.current, d = s.drag; s.drag = null; if (d && performance.now() - d.t > 80) s.vel = 0; };
  const key = (e: KeyboardEvent<HTMLCanvasElement>) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (step) { e.preventDefault(); const s = st.current; s.touched = true; s.angle += step * (e.shiftKey ? 45 : 10); s.dirty = true; } };

  return <canvas ref={canvas} role="img" aria-label={label} tabIndex={0} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
    className="size-full cursor-grab touch-pan-y active:cursor-grabbing" />;
}
