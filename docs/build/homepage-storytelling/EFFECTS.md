# Homepage effects — Concept A "One Thread"

A yellow thread (#FFF110, from the Dony logo) leads the visitor through seven chapters and is finally sewn into the visitor's own uniform. Numbers (#) refer to the Step 2 effects library on the design canvas.

Library choice: **GSAP 3 + ScrollTrigger**. It is free, including its plugins. It drives scroll-scrubbed line drawing, timelines and `matchMedia`, so one code path serves desktop, mobile and reduced motion. It is loaded with a dynamic `import()` at the reader's first input after load, so it never blocks the first paint. The 360° garment is a canvas flip-book of real photos, not WebGL. There is no smooth-scroll hijacking.

**Revision 3 (19 Dec 2026, from the owner's three reference videos).** The bright blue was glaring and the hero had no focal point. The page now runs on a dark blue (`#030723` abyss → `#06104A` midnight, with soft radial blues and a light grain). Logo blue `#0000FE` stays for accents and the yellow `#FFF110` glows. The belief and factory chapters became pinned scenes, chapters are separated by a torn-paper transition, and the reviews became a field of cards. Every move still uses one `expo.out` ease, with no bounce. GSAP now starts at the reader's first scroll, touch, mouse move or key press after load, so it never counts against first paint or blocking time.

| Section | Effect | What the visitor sees | Inspired by | Implementation |
|---|---|---|---|---|
| Whole page | Progress thread | A yellow thread on the left edge grows as you scroll | Editions Summer ’25 progress pill (#13), SVGator self-drawing line (#20) | CSS variable `--p` → `scaleY` |
| Hero | Outfit Display, 360° | A real garment photographed in 72 steps turns on a glowing platform ring. Drag (or arrow keys) to turn it; the ring counter-rotates and a degree readout follows. Six garments (tee, polo, office shirt, work jacket, safety vest, cap) and three colours. It turns slowly by itself on mouse screens once the reader is active | Product turntables on Shopify Editions (#7), owner's request | `canvas` with mask cut-outs from `public/design-templates/*-spin-v1`; frames load only after the first input, 16 ms apart; `role="slider"` |
| Hero | Floating embroidery | Four photos of Dony's own embroidery float around the garment, follow the mouse with depth parallax and glow on hover | Reference video 2 (product cut-outs around a flow), Editions floating objects (#12) | CSS variables `--mx/--my`, `story-float` keyframes, paused off-screen |
| Hero | Headline glow | “uniform.” glows in thread yellow; lines rise from a mask | SVGator expressive typography (#22) | CSS `text-shadow`, `translateY` |
| Chapter breaks | Torn paper | A sheet in the colour of the previous chapter tears away upwards with a ragged edge and fibres, uncovering a grainy grey Dony photo that develops into colour while a huge chapter title rises | Reference video 3 | Sticky stage (190svh); GSAP scrub: paper `yPercent` −140, photo scale 1.3 → 1, grey layer fades out |
| 01 What we believe | Pinned scenes | The screen holds still while scrolling moves through four scenes: Mission, Promise, Vision, Direction. Each has its own Dony photo, which crossfades and settles from a zoom | Reference video 2, Apple-style pinned storytelling (#33) | GSAP `pin` + scrub timeline, `(n−1)×130%` of scroll |
| 01 What we believe | Glowing keywords | Key phrases (e.g. “greatest benefit”, “number one”) get a yellow marker bar drawn under them and a glow | Editorial highlight reveals | `span.key` with `.key-hl` `scaleX` 0 → 1, `text-shadow` |
| 01 What we believe | Floating photos | Two embroidery photos per scene drift in and float beside the copy (desktop) | Reference video 2 | GSAP rise + CSS float |
| 02 Inside the factory | Order flow (pinned) | An example order types itself into a card; a gradient workflow panel opens; the three steps (cut and QC → sew → print and embroider) light up in turn with a blue-violet-yellow glow, and photo badges with facts pop in around the panel | Reference video 2 (Shopify Sidekick flow) | GSAP pin (`+=220%`) on ≥768px: character stagger, `autoAlpha`, glow opacity, `back.out` badges; on phones the steps rise once without a pin |
| 03 Brands | Brand index | Every partner and client is one large row; rows slide in one after another. On hover the name shifts and turns yellow while a thread underlines the row | Editorial index lists (#36) | GSAP stagger; CSS `translateX` + `scaleX` |
| 04 Recognition | Photo settle | Dony's own certificate photos ease from a slight zoom to rest | Editions image reveals (#3) | GSAP scrub `scale` |
| 05 Voices | Review field | The five real reviews sit in a field of blurred, faded blank cards. One review at a time comes forward: it sharpens, grows and gets a blue-violet halo. It moves on every 3.6 s and holds while the pointer is over the field; hover or focus picks a card. On phones the reviews are a plain list | Reference video 1 | CSS `scale`, `opacity`, `filter: blur`; conic gradient halo; React state |
| 05 Voices | Score count | 5.0 counts up | Editions Summer ’23 stat (#8) | GSAP counter |
| 06 Find us | Thread to the pin | The thread runs across a map grid to the workshop pin; a ring pulses | Everlane factories (#32) | GSAP draw + CSS ring (`transform` only) |
| 07 Make yours | Uniform maker | Pick a fabric colour: the tee re-dyes and the stitch line runs again | Editions Winter ’24 swatches (#5), Rive configurator (#40) | React state, SVG fill transition |

**Mobile (360px).** The same chapters in the same order. The belief scenes still pin; the factory flow and the floating photos are off; the review field becomes a list; the embroidery photos around the garment stay still.

**prefers-reduced-motion.** No pins and no torn paper: the belief scenes stack, the factory steps show at once. All CSS loops are off, the garment does not turn by itself and sections only fade in once. A check found 0 hidden blocks and 0 running animations.

**Performance notes.** Decorative loops run only while their section is on screen and only on large mouse screens. The map ring animates `transform`, not an SVG radius, so an idle page does no layout or style work per frame (checked: 0 layouts and 0 style recalculations in 2 s).

**Revision 4 (19 Dec 2026, from the owner's screen recording and seven points).** The chapter breaks left too much empty space and the transitions were ordinary. “Who we sew for” had too much text. The owner asked to reuse the curved card carousel from the recording, to make all motion smooth, to show a real map, to rebuild “Make yours” around Dony's garments, and to move Find us to the end. The new order is: Hero, 01 Belief, 02 Factory, 03 Who we sew for, 04 Recognition, 05 Voices, 06 Make yours, 07 Find us. Section padding is smaller (`py-20`/`py-28`).

| Section | Effect | What the visitor sees | Inspired by | Implementation |
|---|---|---|---|---|
| Whole page | Smooth scroll | Wheel scrolling glides with a little weight; pinned and scrubbed scenes move in step with it. Touch scrolling stays native | Lenis-driven portfolio sites (owner's recording) | Lenis 1.3.32 (`lerp .085`) driven by the GSAP ticker; `ScrollTrigger.update` on each Lenis scroll; off under reduced motion. Triggers are measured again when the page height changes |
| Chapter breaks | Thread-cut split rip (replaces the torn paper) | The closed sheet already shows a huge outlined chapter number and “Chapter NN — title”. A glowing yellow thread runs across the middle, then the sheet rips in two: the top half flies up with a slight twist, the bottom half drops. Behind it the photo develops from grey into colour, zooms out, and the title rises | Owner's recording (split reveals), reference video 3 | Sticky stage (170svh), GSAP scrub from “top 45%”: seam `scaleX` 0 → 1, halves `yPercent` ∓122 with `rotate` −2.5°/2°, photo scale 1.35 → 1, grey layer fades. Jagged SVG edges with fibres |
| 03 Who we sew for | Curved 3D carousel | Twelve real projects as photo cards on the inside of a cylinder, above a perspective grid floor. Scrolling turns the ring; you can also drag it or use ←/→. Cards bend with the turning speed, the hovered card swells towards you, side cards are darker, and the cards fly in from a far cluster the first time. A short caption under it names the project, whether it is a partner today or a past client, and links to Dony's post. Clicking a card opens that post | The owner's recording (curved WebGL gallery with drag bend and hover bulge) | Raw WebGL2 (`work-gl.ts`, no library): bending and bulging in the vertex shader, rounded corners and a placeholder colour that fades into the photo in the fragment shader, grid floor with `fwidth`. Sticky stage 360–420svh; renders only while moving. Without WebGL2 or with reduced motion it is a plain grid of 12 linked cards |
| 06 Make yours | Uniform studio | Nine real Dony garment photos (T-shirt, polo, office shirt, work shirt, work jacket, windbreaker, safety vest, apron, cap). Pick a fabric colour and the new dye spreads out in a circle from the swatch you clicked; pick a garment and the old one sinks away while the new one is wiped in under a glowing yellow seam. The Dony logo (demo) or the visitor's own logo is stitched on row by row with a dashed ring, at the chest, centre, pocket, bib or front. The card leans towards the pointer | Product configurators on Shopify Editions (#5), Rive configurator (#40) | Canvas: the white photo is cut out with its mask, a shading map is stretched from its own folds and multiplied with the colour, then highlights are screened back. Web Animations API: `clip-path` circle, inset wipe, `steps(16)` stitch, dashed ring `stroke-dashoffset`. The studio code loads only when the reader scrolls near it. The visitor's logo stays in the browser (object URL) |
| 07 Find us | Live Google map | A real, dark-styled Google map centred on the Dony workshop, with a “Directions in Google Maps” button. Contact cards lift on hover | Owner's request | `iframe` Google Maps embed with `loading="lazy"`, CSS `invert + hue-rotate` |
| 05 Voices | Smoother cards | The review that comes forward now only grows and brightens; the blur transition is gone | — | `transform` and `opacity` only |
| Hero | Smoother 360° | The garment turns at any angle, not in 5° jumps: the two nearest photos are blended. A drag keeps gliding with inertia after release | Reference video 4 (inertia) | One `requestAnimationFrame` loop; frame crossfade on the canvas |

**Removed in this revision:** the brand index list (replaced by the carousel), the SVG cartoon map with the pin ring (replaced by Google Maps), the SVG tee maker (replaced by the studio).

**Mobile (360–390px).** Same order. The carousel keeps its 3D stage with a wider field of view; the studio stacks the garment above the controls.

**prefers-reduced-motion.** No smooth scroll, no pins. The chapter sheets are already open, “Who we sew for” is the plain grid, and the studio changes without transitions (checked: sheets off screen, 12 grid links, no Lenis).

**Revision 5 (19 Dec 2026, owner's request).** The homepage drops every source link and every [CHỜ XÁC MINH] mark, the “Also sewn for” line, the links on the carousel cards (dragging and scrolling still turn the ring) and the “Dony × WeaveLink” pill above the hero. Find us (07) moved to the contact page, so the homepage now ends with Make yours (06). The homepage has a Vietnamese version: it follows the site's language cookie, and the large Vietnamese headings use smaller sizes so they keep the same line count and do not overlap the photos. The hero heading is set on four lines like the English one. From this revision only laptop widths are checked; mobile and tablet were not changed or tested.

| Page | Effect | What the visitor sees | Inspired by | Implementation |
|---|---|---|---|---|
| /contact | Settling photo | The workshop photo behind the contact card eases from a slight zoom to rest when the page opens | Anantara contact page (owner's reference) | CSS keyframes, `transform: scale(1.08 → 1)`, 1.8 s |
| /contact | Staggered rise | The kicker, heading, lead and contact details rise in one after another; the form card slides in from the right | — | CSS keyframes on `opacity` and `transform`, delays .08–.24 s |
| /contact | Map card and tips on scroll | The address card on the map and the three “what helps us quote faster” tips fade up as they enter the screen | — | CSS scroll-driven animation (`animation-timeline: view()`); browsers without it show them at once |
| /contact | Small hovers | Inputs get a blue focus ring, chips and tips lift a few pixels, the send arrow moves right | — | CSS transitions |

**prefers-reduced-motion on /contact.** All four effects are off.

**Revision 6 (19 Dec 2026, owner's request).** The hero's second button now reads “Contact us” and opens `/contact`. In the promise scene only the nouns glow yellow (“price”, “time”, “quality”); “Right”/“On” and the Vietnamese “Đúng” are white and stay on the same line as their noun. The “Photo: Dony” credit under the awards is gone. The homepage now ends with chapter 07, so the story leads into the catalogue or the contact page. On `/contact` the three quote tips come before the map, and the map card was redesigned.

| Section | Effect | What the visitor sees | Inspired by | Implementation |
|---|---|---|---|---|
| 07 Your next step (new) | Closing thread and two doors | A dashed yellow thread keeps running along the top of the section. Two large cards: “Choose from the catalogue” (photo of Dony's jerseys, yellow button to `/catalog`) and “Talk to the uniform team” (Dony blue, hotline, white button to `/contact`). The heading rises word by word, the cards fade up, and on hover a card lifts while its photo slowly zooms | End-of-story CTAs on Shopify Editions pages | Existing `data-words` and `data-reveal`; SVG `stroke-dashoffset` loop; CSS `translate` and `scale` transitions. The loop and lift are off under reduced motion |
| /contact map card | Address card | A card on the right of the map with a workshop photo header, address, hours and phone rows with icons, and two buttons: “Get directions” (opens Google Maps in a new tab) and “Call us” | — | Static markup; it still fades up as it scrolls into view |

**Revision 7 (19 Dec 2026, owner's request).** Sections that meet without a torn-paper chapter break (03→04, 04→05, 05→06, 06→07) are now joined by a dashed yellow thread. The two backgrounds meet exactly on the thread's wave, with no straight box edge. The thread runs slowly, except under reduced motion. Implementation: the `Seam` SVG in `page.tsx` (`preserveAspectRatio="none"`, `vector-effect: non-scaling-stroke`). It fills from the thread up to the upper section's bottom colour, or, where the upper section ends in a gradient (06), from the thread down to the lower section's colour. The reading-progress thread down the left edge (it ran over the footer) is replaced by a 3px yellow line along the bottom edge of the sticky site header, which grows from left to right. The contact card in chapter 07 shows its photo in full colour under a blue fade; the earlier grey blend looked broken.

**Revision 8 (19 Dec 2026, owner's request).** The reading-progress line is removed entirely: under the site header it was left floating mid-page when the header hid on scroll. The hero's solid drawn thread is replaced by the same dashed `Seam` as the other sections. It sits below every hero control (the hero has extra bottom padding), and below the thread it fills with the colour of chapter 01's sheet (`#06104A`), so the two backgrounds meet on it. “Ask Dony to design it” in Make yours now goes to `/contact`.

## Catalog (S14) redesign — 19 Dec 2026, owner's request

The catalog now uses the homepage's look. Research was done in the browser and on the web:
- Baymard's product-list and filtering research: applied-filter chips that stay visible, option counts, a price filter.
- Awwwards listing pages from The Snowboard Asylum (category pills with product thumbnails, product-card hover), Aarke (clean cards with an action on hover), Dryrobe (a category banner above the grid) and Escape Coffee (an oversized "all products" title with a count).
- B2B uniform sites (UniformMarket's B2B guide, Lands' End Business): paths by industry and role.

| Effect | Where | Inspired by |
|---|---|---|
| Deep-blue hero with grain, a headline that rises in, and a glowing second line that fades in from blur (no clipping mask, so the glow stays soft) | Hero | Homepage hero; Escape Coffee |
| Search inside the hero, plus three live figures (styles with product thumbnails, minimum order, lowest price), computed from the unfiltered catalogue | Hero | Dryrobe |
| Dashed thread seam into the page (the shared `Seam`, now in `home/seam.tsx`) | Hero → categories | Homepage seams |
| Picture tiles for the six level-1 categories that rise in turn, with an image zoom on hover and a thread underline on the active tile; type pills for the open category | Categories | The Snowboard Asylum |
| Filter panel with industry chips (with counts), a gender segmented control, a material radio list and a price range; it stays in view on scroll | Sidebar | Baymard |
| Active-filter chips in thread yellow, each removing its filter | Toolbar | Baymard |
| Product cards that rise in turn whenever results change. On hover the card lifts, the photo zooms and tilts, and a "View details" bar slides up | Grid | Aarke, The Snowboard Asylum |
| "Can't find the right garment?" help card that fills the grid's empty cells; with 12 styles it becomes a wide band after the second row, with a moving dashed thread | Grid | Dryrobe banner, homepage chapter 07 |
| Empty state with a moving thread mark; skeleton cards while loading | Grid | — |

Under reduced motion, the entrances, the glow fade-in and the hover tilts are off.

**Catalog revision 1 (19 Dec 2026, owner's request: make the help card more creative).** The "Can't find the right garment?" card is now a stitched fabric patch:
- A dashed hand stitch runs around its edge, and a needle-and-thread mark sits beside the kicker.
- The key word ("garment" / "mẫu") is in thread yellow with a moving stitched underline.
- The three "What helps us quote faster" items from the contact page appear as numbered chips, with the hotline below them.
- A real photo of Dony's team packing uniforms (`factory-floor.webp`) sits in a tilted white frame that straightens on hover.
- The contact link is a yellow garment hang tag. It hangs on a dashed string from the card's top edge and sways slowly; it stops while hovered or focused, and stays still under reduced motion.

**Catalog revision 2 (19 Dec 2026, owner's request: replace the bordered category boxes with another effect).** The category tiles no longer have boxes. Each category is a round photo patch:
- On hover the photo lifts and zooms, and a dashed Dony-blue running stitch fades in and turns slowly around it.
- The open category sits on a Dony-blue disc that grows in behind it, stitched in yellow, with a blue label and a yellow count chip.
- Keyboard focus shows a blue ring around the photo.
- Under reduced motion the stitch does not turn.
