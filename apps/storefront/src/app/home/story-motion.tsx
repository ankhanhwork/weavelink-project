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
        q("[data-reveal],[data-words],[data-rise],[data-node]").forEach(el => gsap.from(el, { autoAlpha: 0, duration: .6, scrollTrigger: { trigger: el, start: "top 90%", once: true } }));
      });

      mm.add({ full: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 768px)" }, ctx => {
        // A conditions object runs when ANY query matches, so bail out unless motion is allowed.
        if (!ctx.conditions?.full) return;
        const wide = ctx.conditions.wide;
        // Generic reveal.
        q("[data-reveal]").forEach(el => gsap.from(el, { autoAlpha: 0, y: 40, duration: .9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } }));
        // Kinetic quotes: words rise one by one.
        q("[data-words]").forEach(el => gsap.from(el.querySelectorAll(".w"), { yPercent: 110, autoAlpha: 0, rotate: 4, duration: .8, ease: "power3.out", stagger: .045, scrollTrigger: { trigger: el, start: "top 82%", once: true } }));
        // Thread lines draw as you scroll past them.
        q<SVGPathElement>("[data-draw]").forEach(path => {
          const len = path.getTotalLength();
          gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(path, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: path.closest("[data-draw-zone]") ?? path, start: "top 75%", end: "bottom 60%", scrub: .6 } });
        });
        // Factory floors build from the ground up; machines blink on.
        const factory = root.querySelector("[data-factory]");
        if (factory) gsap.timeline({ scrollTrigger: { trigger: factory, start: "top 70%", once: true } })
          .from(q("[data-rise]"), { y: 120, autoAlpha: 0, duration: .9, stagger: .3, ease: "power3.out" })
          .from(q("[data-machine]"), { scale: 0, transformOrigin: "50% 100%", stagger: .02, ease: "back.out(2)" }, "<.3");
        // Constellation: nodes pop in after their thread reaches them.
        q("[data-node]").forEach((el, i) => gsap.from(el, { scale: 0, autoAlpha: 0, transformOrigin: "50% 50%", duration: .5, ease: "back.out(2.4)", delay: i * .05, scrollTrigger: { trigger: "[data-constellation]", start: "top 60%", once: true } }));
        // Rating counts up.
        q("[data-count]").forEach(el => {
          const end = Number(el.dataset.count), o = { v: 0 };
          gsap.to(o, { v: end, duration: 1.6, ease: "power2.out", onUpdate: () => { el.textContent = o.v.toFixed(1); }, scrollTrigger: { trigger: el, start: "top 85%", once: true } });
        });
        // Stacked review cards: earlier cards shrink back as the next one lands.
        const cards = q("[data-stack] > li");
        cards.forEach((card, i) => { if (i < cards.length - 1) gsap.to(card, { scale: .92 + i * .01, autoAlpha: .55, ease: "none", scrollTrigger: { trigger: cards[i + 1], start: "top 85%", end: "top 25%", scrub: true } }); });
        // Awards drop in like frames hung on the thread.
        q("[data-hang]").forEach((el, i) => gsap.from(el, { y: -80, rotate: i % 2 ? 6 : -6, autoAlpha: 0, duration: 1.1, ease: "elastic.out(1, .6)", scrollTrigger: { trigger: el, start: "top 85%", once: true } }));
        // Hero garments drift apart as the hero leaves (desktop only).
        if (wide) q("[data-parallax]").forEach(el => gsap.to(el, { yPercent: Number(el.dataset.parallax), ease: "none", scrollTrigger: { trigger: el.closest("section"), start: "top top", end: "bottom top", scrub: true } }));
      });
      undo = () => { mm.revert(); progress.kill(); };
    };
    const timer = setTimeout(() => void start(), 300); // after hydration and first paint
    return () => { dead = true; clearTimeout(timer); undo?.(); };
  }, []);
  return null;
}
