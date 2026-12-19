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

      // Reading progress: a thin thread along the bottom edge of the sticky site header, fed by one CSS variable.
      root.style.setProperty("--hh", `${document.querySelector("header")?.getBoundingClientRect().height ?? 0}px`);
      const progress = ScrollTrigger.create({ trigger: root, start: "top top", end: "bottom bottom", onUpdate: s => root.style.setProperty("--p", s.progress.toFixed(4)) });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        q("[data-reveal],[data-words],[data-rows] > li,[data-scene-copy]").forEach(el => gsap.from(el, { autoAlpha: 0, duration: .6, scrollTrigger: { trigger: el, start: "top 90%", once: true } }));
      });

      mm.add({ full: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 768px)" }, ctx => {
        // A conditions object runs when ANY query matches, so bail out unless motion is allowed.
        if (!ctx.conditions?.full) return;
        const wide = ctx.conditions.wide, ease = "expo.out";

        // Torn breaks: the thread cuts across the sheet, the two halves rip apart (up and down, with a slight twist),
        // the photo behind develops from grey into colour and the chapter title rises.
        q("[data-tear]").forEach(el => {
          const get = (k: string) => el.querySelector(`[data-tear-${k}]`);
          gsap.timeline({ scrollTrigger: { trigger: el, start: "top 45%", end: "bottom bottom", scrub: .6 } })
            .fromTo(get("seam"), { scaleX: 0, autoAlpha: 1 }, { scaleX: 1, duration: .35, ease: "power2.inOut" }, 0)
            .fromTo(get("top"), { y: 0, yPercent: 0, rotate: 0 }, { y: 0, yPercent: -122, rotate: -2.5, duration: 1, ease: "power2.in" }, .32)
            .fromTo(get("bottom"), { y: 0, yPercent: 0, rotate: 0 }, { y: 0, yPercent: 122, rotate: 2, duration: 1, ease: "power2.in" }, .32)
            .to(get("seam"), { autoAlpha: 0, duration: .2 }, .38)
            .fromTo(get("img"), { scale: 1.35 }, { scale: 1, duration: 1.5, ease: "none" }, .2)
            .fromTo(get("grey"), { autoAlpha: 1 }, { autoAlpha: 0, duration: .7, ease: "none" }, .8)
            .from(get("title"), { yPercent: 60, autoAlpha: 0, duration: .7, ease: "power3.out" }, .85);
        });

        // Belief: one screen stays in place while four scenes play through it.
        const stage = root.querySelector<HTMLElement>("[data-scenes]");
        if (stage) {
          const scenes = q("[data-scene]", stage);
          stage.classList.add("is-pinned");
          gsap.set(scenes.slice(1), { autoAlpha: 0 });
          const tl = gsap.timeline({ scrollTrigger: { trigger: stage, pin: true, start: "top top", end: `+=${(scenes.length - 1) * 130}%`, scrub: .6, anticipatePin: 1 } });
          scenes.forEach((s, i) => {
            if (i === 0) return;
            const prev = scenes[i - 1];
            tl.to(prev.querySelectorAll("[data-scene-copy] > *"), { y: -80, autoAlpha: 0, stagger: .05, duration: .6, ease: "power2.in" }, "+=.6")
              .to(prev.querySelectorAll("[data-float]"), { y: -200, autoAlpha: 0, duration: .7, ease: "power2.in" }, "<")
              .to(prev, { autoAlpha: 0, duration: .5 }, "<.3")
              .to(s, { autoAlpha: 1, duration: .5 }, "<")
              .fromTo(s.querySelector("[data-scene-img]"), { scale: 1.25 }, { scale: 1, duration: 1.6, ease: "none" }, "<")
              .from(s.querySelectorAll("[data-scene-copy] > *"), { y: 90, autoAlpha: 0, stagger: .12, duration: .8, ease: "power3.out" }, "<")
              .from(s.querySelectorAll(".key-hl"), { scaleX: 0, stagger: .15, duration: .5, ease: "power2.out" }, "<.4")
              .from(s.querySelectorAll("[data-float]"), { y: 220, autoAlpha: 0, rotate: 8, stagger: .15, duration: 1, ease: "power3.out" }, "<-.2");
          });
          tl.to({}, { duration: .6 });
          // The first scene's highlights and photos arrive with the stage.
          const first = { trigger: stage, start: "top 60%", once: true };
          gsap.from(scenes[0].querySelectorAll(".key-hl"), { scaleX: 0, stagger: .15, duration: .9, ease, scrollTrigger: first });
          gsap.from(scenes[0].querySelectorAll("[data-float]"), { y: 160, autoAlpha: 0, stagger: .15, duration: 1.4, ease, scrollTrigger: { ...first } });
        }

        // Factory: pinned; an order types itself, opens into a workflow, steps light up in turn, facts float in.
        // Phones: the panel is taller than the screen, so the steps simply rise in instead of pinning.
        const flow = root.querySelector<HTMLElement>("[data-flow]");
        if (flow && !wide) q("[data-node]", flow).forEach(el => gsap.from(el, { y: 40, autoAlpha: 0, duration: 1.1, ease, scrollTrigger: { trigger: el, start: "top 90%", once: true } }));
        if (flow && wide) {
          const glows = q("[data-node-glow]", flow), badges = q("[data-badge]", flow);
          const tl = gsap.timeline({ scrollTrigger: { trigger: flow, pin: true, start: "top top", end: "+=220%", scrub: .6, anticipatePin: 1 } });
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

        // Pins add space to the page, so measure every trigger again in page order.
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
        return () => stage?.classList.remove("is-pinned");
      });
      // Sections that change height after load (the carousel swapping its list for the 3D stage, images) move every
      // later trigger, so re-measure once the page height settles.
      let h = root.offsetHeight, wait = 0;
      const grow = new ResizeObserver(() => { if (root.offsetHeight === h) return; h = root.offsetHeight; clearTimeout(wait); wait = window.setTimeout(() => { ScrollTrigger.refresh(); lenis?.resize(); }, 150); });
      grow.observe(root);
      undo = () => { mm.revert(); progress.kill(); seen.disconnect(); grow.disconnect(); clearTimeout(wait); gsap.ticker.remove(tick); lenis?.destroy(); };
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
