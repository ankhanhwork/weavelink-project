# Homepage effects — Concept A "One Thread"

A yellow thread (#FFF110, from the Dony logo) leads the visitor through seven chapters and is finally sewn into the visitor's own uniform. Numbers (#) refer to the Step 2 effects library on the design canvas.

Library choice: **GSAP 3 + ScrollTrigger**. It is free, including its plugins. It drives scroll-scrubbed line drawing, timelines and `matchMedia`, so one code path serves desktop, mobile and reduced motion. It is loaded with a dynamic `import()` 300 ms after hydration, so it never blocks the first paint. The only CSS loops are the hero garment cycle and the map pin ring. There is no WebGL and no smooth-scroll hijacking.

**Motion language (revised 19 Dec 2026).** The first build looked cheap: bounces, elastic swings, orbiting bubbles, a spinning badge, blinking toy machines and drifting blobs. All of these are gone. Every move now uses one long `expo.out` ease (`cubic-bezier(.16,1,.3,1)`), with no overshoot.

| Section | Effect | What the visitor sees | Inspired by | Implementation |
|---|---|---|---|---|
| Whole page | Progress thread | A yellow thread on the left edge grows as you scroll | Editions Summer ’25 progress pill (#13), SVGator self-drawing line (#20) | CSS variable `--p` → `scaleY` |
| Hero | Headline rise | Each line slides up from a mask | SVGator expressive typography (#22) | CSS `translateY` only, so the LCP is not delayed |
| Hero | Thread draws in | A thin thread draws along the bottom of the hero, behind the copy | SVGator line animation (#20) | `stroke-dashoffset` keyframes, `pathLength=1` |
| Hero | Garment stage | One garment base at a time on a tinted stage, cross-fading every 3 s with a slight settle and a 01/06 counter | Editions product stage (#7) | CSS opacity + scale keyframes, staggered delays |
| Hero | Parallax exit | The stage drifts up as the hero leaves (≥768px) | Editions Fall ’26 floating objects (#12) | GSAP scrub `yPercent` |
| All chapters | Masked headlines | Each heading rises word by word out of its own mask | SVGator kinetic type (#22) | GSAP stagger on split words |
| 01 Belief | Promise cards | A yellow stitch runs along the bottom of the card on hover | Dribbble bento micro-motion (#18) | CSS `scaleX` on hover |
| 02 Factory | Process thread | The three steps (cut and QC → sew → print and embroider) sit on a vertical line that fills blue as you scroll. Each step slides into line and its number swells when the thread reaches it | Scrollytelling step lists (#33) | GSAP scrub `scaleY`, `x`, `scale`; sticky heading on desktop |
| 03 Brands | Brand index | Every partner and client is one large row; rows slide in one after another. On hover the name shifts and turns yellow while a thread underlines the row | Editorial index lists (#36) | GSAP stagger; CSS `translateX` + `scaleX` |
| 04 Recognition | Photo settle | Dony's own certificate photos ease from a slight zoom to rest as they cross the screen; the facts sit beside them, no flip | Editions image reveals (#3) | GSAP scrub `scale` |
| 05 Voices | Score count | 5.0 counts up | Editions Summer ’23 stat (#8) | GSAP counter |
| 05 Voices | Stacked reviews | Review cards stick and stack; earlier ones recede | Webflow testimonial stack (#30) | CSS `sticky` + GSAP scrub `scale`/opacity |
| 06 Find us | Thread to the pin | The thread runs across a map grid to the workshop pin; a ring pulses | Everlane factories (#32) | GSAP draw + CSS ring |
| 06 Find us | Contact tiles | Phone and email tiles lift on hover | SVGator hover (#25) | CSS transform |
| 07 Make yours | Uniform maker | Pick a fabric colour: the tee re-dyes and the stitch line runs again | Editions Winter ’24 swatches (#5), Rive configurator (#40) | React state, SVG fill transition |

**Mobile (360px).** The same chapters in the same order; the parallax is off.

**prefers-reduced-motion.** All CSS loops are off, and the thread lines show drawn. The hero shows the first garment only. Sections only fade in once. A check found 0 hidden blocks and 0 running animations.
