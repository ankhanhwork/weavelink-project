// One turntable engine for every turning garment on the homepage (the hero 360° display and the "Make yours" studio).
// It owns the angle and the only animation loop; the caller just draws the angle it is given.
// - The angle is a continuous float that is never wrapped here, so 359° → 360° is an ordinary step; the caller
//   normalises it when it draws. Nothing ever resets or jumps back.
// - Motion follows elapsed time, not frames, so the speed is the same at 60, 120 or 144 Hz and after a slow frame.
// - Speed always eases toward a target: the auto-turn when nobody touches it, nothing while the next photos are still
//   loading, and after a fling the release speed dies away (exponential, frame-rate independent). No step in speed.
// - Dragging follows the pointer exactly (pointer capture, coalesced events), and the angle is drawn once per frame.

export type SpinOptions = {
  /** Auto-turn speed in degrees per second; 0 turns only by hand. */
  speed: number;
  /** Whether to draw this angle now. False means "not ready yet, ask again next frame". */
  draw: (deg: number) => boolean;
  /** False while the photos just ahead are not ready: the auto-turn eases to a stop instead of outrunning them. */
  ahead?: (deg: number, dir: number) => boolean;
  /** Degrees per pixel of drag, from the element width. */
  perPx?: (width: number) => number;
  /** Seconds after the last touch before the auto-turn comes back. */
  resume?: number;
  onTouch?: () => void;
};

const DAMP = 2.6, RAMP = .7, MAX_FLING = 720, STILL_MS = 60;

export class SpinController {
  angle = 0;
  private vel = 0;
  private dirty = true;
  private seen = false;
  private raf = 0;
  private last = 0;
  private idle = 0;
  private goal: number | null = null;
  private drag: null | { id: number; x: number; a: number; k: number; t: number; v: number; px: number } = null;
  private reduce = false;
  private off: (() => void)[] = [];
  private o: Required<Pick<SpinOptions, "perPx" | "resume">> & SpinOptions;

  constructor(o: SpinOptions) {
    this.o = { perPx: w => 300 / Math.max(w, 1), resume: 2.5, ...o };
    this.reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.idle = this.o.resume; // start turning (softly) as soon as it can
  }

  /** Something other than the angle changed (garment, colour, print, size): draw again on the next frame. */
  invalidate() { this.dirty = true; this.wake(); }
  /** Another auto-turn speed; the turn eases to it. */
  setSpeed(speed: number) { this.o.speed = speed; this.wake(); }
  /** Jumps without motion, e.g. a new garment that should face the visitor. */
  set(deg: number) { this.angle = deg; this.vel = 0; this.goal = null; this.invalidate(); }

  /** Wires pointer, keyboard and visibility to the element that is dragged; returns the clean-up. */
  attach(el: HTMLElement) {
    const on = <K extends keyof HTMLElementEventMap>(t: K, f: (e: HTMLElementEventMap[K]) => void, opt?: AddEventListenerOptions) => { el.addEventListener(t, f as EventListener, opt); this.off.push(() => el.removeEventListener(t, f as EventListener)); };
    on("pointerdown", e => {
      if (e.button > 0) return;
      el.setPointerCapture(e.pointerId);
      this.drag = { id: e.pointerId, x: e.clientX, a: this.angle, k: this.o.perPx(el.clientWidth), t: e.timeStamp, v: 0, px: e.clientX };
      this.vel = 0; this.goal = null; this.o.onTouch?.(); this.wake();
    });
    on("pointermove", e => {
      const d = this.drag; if (!d || e.pointerId !== d.id) return;
      // Velocity from every coalesced sample, smoothed over about 50 ms, so the release speed is steady.
      for (const c of e.getCoalescedEvents?.() ?? [e]) {
        const dt = (c.timeStamp - d.t) / 1000;
        if (dt > 0) { const v = (c.clientX - d.px) * d.k / dt, a = 1 - Math.exp(-dt / .05); d.v += (v - d.v) * a; }
        d.px = c.clientX; d.t = c.timeStamp;
      }
      // Dragging right carries the front of the garment to the right, the way a hand turns a real one.
      this.angle = d.a + (e.clientX - d.x) * d.k; this.dirty = true;
    });
    const up = (e: PointerEvent) => {
      const d = this.drag; if (!d || e.pointerId !== d.id) return;
      this.drag = null; this.idle = 0;
      // A pointer that stopped before letting go leaves the garment where it is.
      this.vel = this.reduce || e.timeStamp - d.t > STILL_MS ? 0 : Math.max(-MAX_FLING, Math.min(MAX_FLING, d.v));
      this.wake();
    };
    on("pointerup", up); on("pointercancel", up); on("lostpointercapture", up);
    on("keydown", e => {
      const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: 1, ArrowDown: -1 } as Record<string, number>)[e.key];
      if (!step) return;
      e.preventDefault(); this.o.onTouch?.(); this.idle = 0; this.vel = 0;
      const to = (this.goal ?? this.angle) + step * (e.shiftKey ? 45 : 10);
      if (this.reduce) { this.angle = to; this.dirty = true; } else this.goal = to;
      this.wake();
    });
    const io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; if (this.seen) this.wake(); });
    io.observe(el); this.off.push(() => io.disconnect());
    const vis = () => { this.last = 0; if (!document.hidden) this.wake(); };
    document.addEventListener("visibilitychange", vis); this.off.push(() => document.removeEventListener("visibilitychange", vis));
    return () => this.dispose();
  }

  dispose() { cancelAnimationFrame(this.raf); this.raf = 0; this.off.splice(0).forEach(f => f()); }

  private wake() { if (!this.raf && this.seen && !document.hidden) { this.last = 0; this.raf = requestAnimationFrame(this.tick); } }

  private tick = (now: number) => {
    this.raf = 0;
    // A long gap (hidden tab, first frame) counts as one normal frame, so nothing leaps ahead.
    const dt = this.last ? Math.min((now - this.last) / 1000, 1 / 20) : 1 / 60; this.last = now;
    const o = this.o, before = this.angle;
    if (!this.drag) {
      this.idle += dt;
      if (this.goal !== null) {
        // Arrow keys glide to the next stop instead of snapping.
        const r = this.goal - this.angle; this.angle += r * (1 - Math.exp(-14 * dt));
        if (Math.abs(r) < .02) { this.angle = this.goal; this.goal = null; }
      } else {
        const auto = !this.reduce && o.speed > 0 && this.idle >= o.resume, dir = Math.sign(this.vel) || 1;
        let target = auto ? o.speed : 0;
        if (target && o.ahead && !o.ahead(this.angle, dir)) target = 0;
        // Above the target (a fling) the speed dies away; below it (a start or restart) it builds up. Both smoothly.
        const k = Math.abs(this.vel) > Math.abs(target) ? DAMP : 1 / RAMP;
        this.vel = target + (this.vel - target) * Math.exp(-k * dt);
        if (!target && Math.abs(this.vel) < .3) this.vel = 0;
        this.angle += this.vel * dt;
      }
    }
    if (this.angle !== before) this.dirty = true;
    if (this.dirty && o.draw(this.angle)) this.dirty = false;
    // The loop runs while there is something to show, and sleeps (no frames at all) when the garment is still.
    const busy = this.drag || this.goal !== null || this.vel || this.dirty || (!this.reduce && o.speed > 0);
    if (busy && this.seen && !document.hidden) this.raf = requestAnimationFrame(this.tick);
  };
}
