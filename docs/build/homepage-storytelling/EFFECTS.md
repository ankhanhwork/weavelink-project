# Homepage effects — Concept A "One Thread"

A yellow thread (#FFF110, from the Dony logo) leads the visitor through seven chapters and is finally sewn into the visitor's own uniform. Numbers (#) refer to the Step 2 effects library on the design canvas.

Library choice: **GSAP 3 + ScrollTrigger**. It is free, including its plugins. It drives scroll-scrubbed line drawing, timelines and `matchMedia`, so one code path serves desktop, mobile and reduced motion. It is loaded with a dynamic `import()` 300 ms after hydration, so it never blocks the first paint. Simple loops (orbit, badge, marquee, pin ring, gradient drift) are plain CSS keyframes. There is no WebGL and no smooth-scroll hijacking.

| Section | Effect | What the visitor sees | Inspired by | Implementation |
|---|---|---|---|---|
| Whole page | Progress thread | A yellow thread on the left edge grows as you scroll | Editions Summer ’25 progress pill (#13), SVGator self-drawing line (#20) | CSS variable `--p` → `scaleY` |
| Hero | Thread draws in | The thread swings across the blue hero on load | SVGator line animation (#20) | `stroke-dashoffset` keyframes, `pathLength=1` |
| Hero | Headline rise | Each line slides up from a mask | SVGator expressive typography (#22) | CSS `translateY` only, so the LCP is not delayed |
| Hero | Garment orbit | Six garment bases orbit the Dony mark and stay upright; hover zooms | Editions Summer ’24 glass orbs (#7), Dribbble Kumo (#14) | CSS rotate + counter-rotate |
| Hero | Spinning badge | “Made in Ho Chi Minh City • From 30 pieces” turns slowly | Editions Summer ’22 circular badge (#10) | SVG `textPath` + rotate |
| Hero | Parallax exit | The orbit drifts up as the hero leaves (≥768px) | Editions Fall ’26 floating objects (#12) | GSAP scrub `yPercent` |
| 01 Belief | Kinetic quote | The mission rises word by word | SVGator kinetic type (#22) | GSAP stagger on split words |
| 01 Belief | Thread underline | A wavy thread draws across the chapter as you scroll | SVGator self-drawing line (#20) | GSAP scrub `strokeDashoffset` |
| 01 Belief | Promise cards | Right price / On time / Right quality lift; a yellow stitch runs along the bottom on hover | Dribbble bento micro-motion (#18) | CSS `scaleX` on hover |
| 02 Factory | Building rises | Three isometric floors (cut/QC, sew, print/embroider) stack up | Editions Winter ’23 cutaway (#4), Dribbble Purpose Green (#17) | GSAP timeline, once |
| 02 Factory | Machines switch on | Machines pop in, lights blink, sewing needles bob | igloo.inc hotspots (#35) | GSAP `back.out` + CSS loops |
| 03 Brands | Constellation | Threads run from Dony to each brand; partners glow yellow, past clients white | Editions Fall ’26 network graph (#2) | SVG + GSAP draw + node pop |
| 03 Brands | Marquee (mobile) | Brand names scroll on a ribbon below 768px | GSAP showcase ribbon (#36) | CSS `translateX` loop |
| 04 Recognition | Hanging frames | The certificates drop in and swing on the thread | Shopify crate (#1), Codrops Origami (#37) | GSAP `elastic.out` |
| 04 Recognition | Flip card + shine | “Read the details” flips the frame to the facts and source; a light follows the cursor | Shopify crate flip (#1), Webflow shine card (#28) | CSS 3D `rotateY`, radial gradient on `--x/--y` |
| 05 Voices | Glowing score | 5.0 counts up over a yellow glow | Editions Summer ’23 glowing stat (#8) | GSAP counter |
| 05 Voices | Stacked reviews | Review cards stick and stack; earlier ones shrink back | Webflow testimonial stack (#30) | CSS `sticky` + GSAP scrub `scale`/opacity |
| 06 Find us | Thread to the pin | The thread runs across a map grid to the workshop pin; a ring pulses | Everlane factories (#32) | GSAP draw + CSS ring |
| 06 Find us | Contact tiles | Phone and email tiles lift on hover | SVGator hover (#25) | CSS transform |
| 07 Make yours | Gradient drift | Blue and yellow light drift slowly behind the CTA | Stripe gradient (#24) | CSS transform keyframes |
| 07 Make yours | Uniform maker | Pick a fabric colour: the tee re-dyes and the stitch line runs again | Editions Winter ’24 swatches (#5), Rive configurator (#40) | React state, SVG fill transition |

**Mobile (360px).** The constellation is replaced by lists and a marquee, the parallax is off, and every chapter keeps its order and content.

**prefers-reduced-motion.** All CSS loops are off, and the thread lines show drawn. Sections only fade in once, and award cards cross-fade instead of flipping. A check found 0 hidden blocks and 0 running animations.
