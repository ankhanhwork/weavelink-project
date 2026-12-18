"use client";
import { useEffect } from "react";

// Scroll choreography for the homepage. GSAP loads after first paint so it never blocks LCP.
// Everything is visible without JS; animations only start from an element's current state.
export function StoryMotion() {
  useEffect(() => {
    let undo: (() => void) | undefined, dead = false;
    const start = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (dead) return;
      gsap.registerPlugin(ScrollTrigger);
      const root = document.querySelector<HTMLElement>(".story");
      if (!root) return;
      const mm = gsap.matchMedia();
      const q = <T extends Element = HTMLElement>(s: string) => gsap.utils.toArray<T>(s, root);

      // Progress thread down the left edge: one CSS variable feeding a scaleY transform.
      const progress = ScrollTrigger.create({ trigger: root, start: "top top", end: "bottom bottom", onUpdate: s => root.style.setProperty("--p", s.progress.toFixed(4)) });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        q("[data-reveal],[data-words],[data-rows] > li").forEach(el => gsap.from(el, { autoAlpha: 0, duration: .6, scrollTrigger: { trigger: el, start: "top 90%", once: true } }));
      });

      mm.add({ full: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 768px)" }, ctx => {
        // A conditions object runs when ANY query matches, so bail out unless motion is allowed.
        if (!ctx.conditions?.full) return;
        const wide = ctx.conditions.wide;
        // One motion language everywhere: long expo ease-out, no bounce, no elastic.
        const ease = "expo.out";
        q("[data-reveal]").forEach(el => gsap.from(el, { autoAlpha: 0, y: 32, duration: 1.3, ease, scrollTrigger: { trigger: el, start: "top 88%", once: true } }));
        // Headlines: each word slides up out of its own mask.
        q("[data-words]").forEach(el => gsap.from(el.querySelectorAll(".w"), { yPercent: 105, duration: 1.2, ease, stagger: .04, scrollTrigger: { trigger: el, start: "top 85%", once: true } }));
        // Thread lines draw as you scroll past them.
        q<SVGPathElement>("[data-draw]").forEach(path => {
          const len = path.getTotalLength();
          gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(path, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: path.closest("section") ?? path, start: "top 70%", end: "center 50%", scrub: .6 } });
        });
        // Factory: the blue thread fills down the steps.
        const steps = root.querySelector("[data-steps]");
        if (steps) {
          gsap.fromTo(steps.querySelector("[data-fill]"), { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: steps, start: "top 60%", end: "bottom 60%", scrub: .4 } });
          q("[data-step]").forEach(el => {
            // Text stays at full contrast; the step slides into line and its badge swells as the thread reaches it.
            const st = { trigger: el, start: "top 80%", end: "top 50%", scrub: true };
            gsap.fromTo(el.lastElementChild, { x: 48 }, { x: 0, ease: "none", scrollTrigger: st });
            gsap.fromTo(el.firstElementChild, { scale: .45 }, { scale: 1, ease: "none", scrollTrigger: st });
          });
        }
        // Brand index: rows slide in one after another.
        q("[data-rows]").forEach(list => gsap.from(list.children, { yPercent: 40, autoAlpha: 0, duration: 1.1, ease, stagger: .06, scrollTrigger: { trigger: list, start: "top 80%", once: true } }));
        // Award photos settle from a slight zoom while they cross the screen.
        q("[data-zoom]").forEach(img => gsap.fromTo(img, { scale: 1.15 }, { scale: 1, ease: "none", scrollTrigger: { trigger: img, start: "top bottom", end: "bottom 40%", scrub: true } }));
        // Rating counts up.
        q("[data-count]").forEach(el => {
          const end = Number(el.dataset.count), o = { v: 0 };
          gsap.to(o, { v: end, duration: 1.8, ease, onUpdate: () => { el.textContent = o.v.toFixed(1); }, scrollTrigger: { trigger: el, start: "top 85%", once: true } });
        });
        // Stacked review cards: earlier cards recede as the next one lands.
        const cards = q("[data-stack] > li");
        cards.forEach((card, i) => { if (i < cards.length - 1) gsap.to(card, { scale: .94 + i * .01, autoAlpha: .6, ease: "none", scrollTrigger: { trigger: cards[i + 1], start: "top 85%", end: "top 25%", scrub: true } }); });
        // Hero stage drifts up as the hero leaves (desktop only).
        if (wide) q("[data-parallax]").forEach(el => gsap.to(el, { yPercent: Number(el.dataset.parallax), ease: "none", scrollTrigger: { trigger: el.closest("section"), start: "top top", end: "bottom top", scrub: true } }));
      });
      undo = () => { mm.revert(); progress.kill(); };
    };
    const timer = setTimeout(() => void start(), 300); // after hydration and first paint
    return () => { dead = true; clearTimeout(timer); undo?.(); };
  }, []);
  return null;
}
