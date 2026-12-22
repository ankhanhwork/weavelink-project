"use client";
import { useEffect } from "react";

// Scroll choreography for the homepage. GSAP loads on first input after load, so it never blocks LCP or TBT.
// Everything is visible without JS; animations only start from an element's current state.
export function StoryMotion() {
  useEffect(() => {
    let undo: (() => void) | undefined, dead = false;
    const start = async () => {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const [{ gsap }, { ScrollTrigger }, lenisMod] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger"), reduce ? null : import("lenis")]);
      if (dead) return;
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
      // Smooth, weighted wheel scrolling (Lenis) driven by GSAP's ticker, so scroll and scrubbed motion share one frame.
      // Touch scrolling stays native. Off under reduced motion.
      let lenis: InstanceType<NonNullable<typeof lenisMod>["default"]> | undefined;
      const tick = (t: number) => lenis?.raf(t * 1000);
      if (lenisMod) {
        lenis = new lenisMod.default({ lerp: .085, anchors: true, autoRaf: false });
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
      }
      const root = document.querySelector<HTMLElement>(".story");
      if (!root) return;
      const mm = gsap.matchMedia();
      const q = <T extends Element = HTMLElement>(s: string, el: Element = root) => gsap.utils.toArray<T>(s, el);

      // Decorative loops run only in sections that are on screen.
      const seen = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("in-view", e.isIntersecting)));
      root.querySelectorAll(":scope > section").forEach(s => seen.observe(s));


      mm.add("(prefers-reduced-motion: reduce)", () => {
        q("[data-reveal],[data-words],[data-rows] > li,[data-scene-copy]").forEach(el => gsap.from(el, { autoAlpha: 0, duration: .6, scrollTrigger: { trigger: el, start: "top 90%", once: true } }));
      });

      mm.add({ full: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 768px)" }, ctx => {
        // A conditions object runs when ANY query matches, so bail out unless motion is allowed.
        if (!ctx.conditions?.full) return;
        const wide = ctx.conditions.wide, ease = "expo.out";

        // The chapter break: the thread glows across the foot of the act-01 sheet, the sheet tears off and flies up out of
        // the frame (torn edge too), the photo behind develops from grey into colour and the title rises. It plays by
        // itself once the break is well in view; the page never holds the scroll for it.
        q("[data-tear]").forEach(el => {
          const get = (k: string) => el.querySelector(`[data-tear-${k}]`);
          gsap.timeline({ scrollTrigger: { trigger: el, start: "top 60%", once: true } }).timeScale(.6)
            .fromTo(get("seam"), { scaleX: 0 }, { scaleX: 1, duration: .4, ease: "power2.inOut" }, 0)
            .fromTo(get("top"), { yPercent: 0 }, { yPercent: -125, duration: 1.1, ease: "power3.in" }, .4)
            .fromTo(get("img"), { scale: 1.3 }, { scale: 1, duration: 1.6, ease: "power2.out" }, .4)
            .fromTo(get("grey"), { autoAlpha: 1 }, { autoAlpha: 0, duration: .8, ease: "none" }, .9)
            .from(get("title"), { yPercent: 40, autoAlpha: 0, duration: .8, ease: "power3.out" }, 1);
        });

        // Threads that are sewn as the reader goes on (the running stitch beside the factory steps).
        q("[data-grow]").forEach(el => gsap.fromTo(el, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: el.parentElement ?? el, start: "top 75%", end: "bottom 55%", scrub: .6 } }));

        // Belief: four scenes take turns in one screen by themselves while it is on screen (no scroll pin),
        // and pause while the visitor points at them.
        const stage = root.querySelector<HTMLElement>("[data-scenes]");
        const listeners = new AbortController();
        let beliefTl: gsap.core.Timeline | undefined;
        if (stage) {
          const scenes = q("[data-scene]", stage), n = scenes.length;
          stage.classList.add("is-pinned");
          gsap.set(scenes.slice(1), { autoAlpha: 0 });
          const dots = q<HTMLButtonElement>("[data-scene-dot]"), at: number[] = [0];
          let active = -1;
          const mark = (k: number) => {
            if (active === k) return;
            active = k;
            dots.forEach((d, j) => d.setAttribute("aria-current", String(j === k)));
          };
          const tl = beliefTl = gsap.timeline({ paused: true, repeat: -1, onUpdate: () => {
            // The dot follows the scene coming in, from the start of its fade.
            const t = tl.time();
            let k = 0;
            at.forEach((x, j) => { if (t >= x - 1.4) k = j; });
            mark(k % n);
          } });
          mark(0);
          scenes.forEach((prev, i) => {
            const s = scenes[(i + 1) % n];
            tl.to(prev.querySelectorAll("[data-scene-copy] > *"), { y: -60, autoAlpha: 0, stagger: .05, duration: .5, ease: "power2.in" }, "+=4")
              .to(prev.querySelectorAll("[data-float]"), { y: -160, autoAlpha: 0, duration: .6, ease: "power2.in" }, "<")
              .to(prev, { autoAlpha: 0, duration: .5 }, "<.3")
              .fromTo(s, { autoAlpha: 0 }, { autoAlpha: 1, duration: .5, immediateRender: false }, "<")
              .fromTo(s.querySelector("[data-scene-img]"), { scale: 1.2 }, { scale: 1, duration: 4.5, ease: "none", immediateRender: false }, "<")
              .fromTo(s.querySelectorAll("[data-scene-copy] > *"), { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .12, duration: .8, ease: "power3.out", immediateRender: false }, "<")
              .fromTo(s.querySelectorAll(".key-hl"), { scaleX: 0 }, { scaleX: 1, stagger: .15, duration: .5, ease: "power2.out", immediateRender: false }, "<.4")
              .fromTo(s.querySelectorAll("[data-float]"), { y: 180, autoAlpha: 0, rotate: 8 }, { y: 0, autoAlpha: 1, rotate: 0, stagger: .15, duration: 1, ease: "power3.out", immediateRender: false }, "<-.2");
            at.push(tl.duration());
          });
          // Open the fully visible scene, then continue the loop from there.
          const show = (j: number) => {
            tl.time(at[j]);
            gsap.fromTo(stage, { autoAlpha: .35 }, { autoAlpha: 1, duration: .45, ease: "power2.out" });
            mark(j); sync();
          };
          dots.forEach((d, j) => d.addEventListener("click", () => show(j), listeners));
          q<HTMLButtonElement>("[data-scene-step]").forEach(button => {
            const step = Number(button.dataset.sceneStep);
            button.addEventListener("click", () => show((active + step + n) % n), listeners);
          });
          let inView = false, hover = false;
          const sync = () => { if (inView && !hover && !document.hidden) tl.play(); else tl.pause(); };
          ScrollTrigger.create({ trigger: stage, start: "top 75%", end: "bottom 25%", onToggle: self => { inView = self.isActive; sync(); } });
          const area = stage.parentElement ?? stage;
          area.addEventListener("pointerenter", () => { hover = true; sync(); }, listeners);
          area.addEventListener("pointerleave", () => { hover = false; sync(); }, listeners);
          // The first scene's highlights and photos arrive with the stage.
          const first = { trigger: stage, start: "top 60%", once: true };
          gsap.from(scenes[0].querySelectorAll(".key-hl"), { scaleX: 0, stagger: .15, duration: .9, ease, scrollTrigger: first });
          gsap.from(scenes[0].querySelectorAll("[data-float]"), { y: 160, autoAlpha: 0, stagger: .15, duration: 1.4, ease, scrollTrigger: { ...first } });
        }

        // Factory: once the panel is in view, an order types itself, opens into a workflow, steps light up in turn and
        // facts float in, all by itself; the page keeps scrolling freely.
        // Phones: the panel is taller than the screen, so the steps simply rise in instead of pinning.
        const flow = root.querySelector<HTMLElement>("[data-flow]");
        if (flow && !wide) q("[data-node]", flow).forEach(el => gsap.from(el, { y: 40, autoAlpha: 0, duration: 1.1, ease, scrollTrigger: { trigger: el, start: "top 90%", once: true } }));
        if (flow && wide) {
          const glows = q("[data-node-glow]", flow), badges = q("[data-badge]", flow);
          const tl = gsap.timeline({ scrollTrigger: { trigger: flow, start: "top 60%", once: true } }).timeScale(.6);
          tl.from(flow.querySelectorAll(".ch"), { autoAlpha: 0, stagger: .02, duration: .01 })
            .from(flow.querySelector("[data-workflow]"), { yPercent: 25, scale: .9, autoAlpha: 0, duration: .5, ease: "power3.out" }, "+=.15")
            .from(q("[data-node]", flow), { y: 40, autoAlpha: 0, stagger: .15, duration: .4, ease: "power3.out" }, "<.2");
          glows.forEach((g, i) => {
            tl.to(g, { autoAlpha: 1, duration: .3 }, "+=.2");
            if (i) tl.to(glows[i - 1], { autoAlpha: 0, duration: .3 }, "<");
            (i === glows.length - 1 ? badges.slice(i) : badges.slice(i, i + 1)).forEach(b => tl.from(b, { scale: .4, y: 60, autoAlpha: 0, duration: .4, ease: "back.out(1.4)" }, "<"));
          });
          tl.to({}, { duration: .4 });
        }

        q("[data-reveal]").forEach(el => gsap.from(el, { autoAlpha: 0, y: 32, duration: 1.3, ease, scrollTrigger: { trigger: el, start: "top 88%", once: true } }));
        q("[data-words]").forEach(el => gsap.from(el.querySelectorAll(".w"), { yPercent: 105, duration: 1.2, ease, stagger: .04, scrollTrigger: { trigger: el, start: "top 85%", once: true } }));
        q<SVGPathElement>("[data-draw]").forEach(path => {
          const len = path.getTotalLength();
          gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(path, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: path.closest("section") ?? path, start: "top 70%", end: "center 50%", scrub: .6 } });
        });
        q("[data-rows]").forEach(list => gsap.from(list.children, { yPercent: 40, autoAlpha: 0, duration: 1.1, ease, stagger: .06, scrollTrigger: { trigger: list, start: "top 80%", once: true } }));
        q("[data-zoom]").forEach(img => gsap.fromTo(img, { scale: 1.15 }, { scale: 1, ease: "none", scrollTrigger: { trigger: img, start: "top bottom", end: "bottom 40%", scrub: true } }));
        q("[data-count]").forEach(el => {
          const end = Number(el.dataset.count), o = { v: 0 };
          gsap.to(o, { v: end, duration: 1.8, ease, onUpdate: () => { el.textContent = o.v.toFixed(1); }, scrollTrigger: { trigger: el, start: "top 85%", once: true } });
        });

        // Measure every trigger again in page order once all are set up.
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
        return () => { listeners.abort(); beliefTl?.kill(); stage?.classList.remove("is-pinned"); };
      });
      // Sections that change height after load (the carousel swapping its list for the 3D stage, images) move every
      // later trigger, so re-measure once the page height settles.
      let h = root.offsetHeight, wait = 0;
      const grow = new ResizeObserver(() => { if (root.offsetHeight === h) return; h = root.offsetHeight; clearTimeout(wait); wait = window.setTimeout(() => { ScrollTrigger.refresh(); lenis?.resize(); }, 150); });
      grow.observe(root);
      undo = () => { mm.revert(); seen.disconnect(); grow.disconnect(); clearTimeout(wait); gsap.ticker.remove(tick); lenis?.destroy(); };
    };
    // The hero needs none of this, so set up the scroll story at the first sign of a reader
    // (scroll, wheel, touch, mouse move, key), after load. Nothing below the fold is hidden while it waits.
    const evs = ["scroll", "wheel", "touchstart", "pointermove", "keydown"] as const;
    const off = () => evs.forEach(e => window.removeEventListener(e, go));
    const go = () => { off(); void start(); };
    const arm = () => evs.forEach(e => window.addEventListener(e, go, { once: true, passive: true }));
    if (document.readyState === "complete") arm(); else window.addEventListener("load", arm, { once: true });
    return () => { dead = true; off(); window.removeEventListener("load", arm); undo?.(); };
  }, []);
  return null;
}
