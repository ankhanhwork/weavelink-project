# Screen Spec: S01 Home Page

| Field | Value |
|---|---|
| Screen ID | `S01` |
| Screen name | Home Page |
| Actor | Guest and all authenticated roles |
| Priority | Must (MVP) |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/` |
| Mockup image | img/S01-01-home-page.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22; spec sync 2 (2026-12-22, Claude for Long): minimum 10 (C-06), 3D T-shirt and studio models, belief arrows, phone menu; owner answers 2026-12-22 (C-07) |


## 1. Purpose

**Shown when:** Anyone opens `/` on the storefront. The Home page is a bilingual (English / Vietnamese, from the header language toggle) storytelling page, concept "One Thread", that introduces Dony and leads the visitor to the catalogue (S14) or to Contact (S03). Its text, facts, reviews and project list are fixed content in the website (`apps/storefront/src/app/home/content.ts`, `copy.ts`); photos come from Dony's own site (garment.dony.vn) with Dony's permission. The phone, address and email come from System configuration (S49), with built-in fallback values when the configuration cannot be read; other contact content is fixed. The page does not query products, prices or any account data.

The shared storefront header (brand, Home / Catalog / Contact, plus My designs and My orders when signed in, language toggle, account menu with sign-in or the user's menu and notifications; the signed-in links follow the session checked in the browser, and on phones up to 700 px wide a signed-in Customer's links fold into a "Main menu" button that closes on Escape or a click outside) and the footer (company name, and address, phone and public email from system configuration, Product catalog and Contact us links) frame every storefront page. The Dony AI chat button (S14 §Dony AI) floats on every storefront page.

**The user leaves this screen when:** They follow a call to action (S14 or S03) or a header/footer link.

## 2. Mockup

![Dony made-to-order customer storefront](img/S01-01-home-page.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Hero | Section | Heading "One thread. Every uniform." (VI "Một đường chỉ. Mọi bộ đồng phục."), lead text, three facts (100+ garment workers, 4 production lines, 10 pieces minimum) | Yes | Fixed content. The minimum matches the system minimum order of 10 (MFG-04 BR-002; owner answer to C-06, BUG-30). |
| 2 | Hero actions | Links | "Design your uniform" → `/catalog`; "Contact us" → `/contact` | Yes | Public routes. |
| 3 | 360° garment display | Interactive canvas (slider) | Garment choice (T-shirt, Polo, Office shirt, Work jacket, Safety vest, Cap), colour (Navy, White, Black), embroidery chips; drag or arrow keys turn 0–359°. The T-shirt is drawn from its real 3D model (front-view poster until it is ready; the photos if the model fails to load); the other garments use the turntable photos | Yes | Keyboard operable; announces garment, colour and angle. |
| 4 | Chapter rail | Anchor navigation | Dots linking to the chapters (`#belief`, `#factory`, `#proof`, `#work`, `#studio`) | Yes | `aria-current="location"` on the current chapter. |
| 5 | 01 What we believe | Scroll scenes | Four belief scenes with photo, highlighted key words and client chips; step dots open a scene, with "Previous slide" / "Next slide" arrow buttons on either side of the dots | Yes | Scenes play in one screen; reduced motion shows them without animation. |
| 6 | 02 Inside the factory | Section | Torn-paper chapter break, "Your order never leaves Dony's hands.", example order and a numbered workflow of Dony's floors with facts ("Orders from 10 pieces"), embroidery badges ("From 10 pieces") | Yes | Fixed content. |
| 7 | Proof | Section | Google Maps rating (score and review count), customer review field (original language shown on request), Recognition with Dony's certificate photos | Yes | Fixed content; no live review fetch. |
| 8 | 03 Who we sew for | Carousel | Curved carousel of real projects (Partner today / Past client), previous/next and drag | Yes | Keyboard operable. |
| 9 | Make yours (studio) | Interactive demo | 1 · Garment (9 garments, drawn from the same 3D models as S22, with the Design photo as poster while loading and as fallback), 2 · Fabric colour (Navy, White, Black), 3 · Logo: the "DONY logo (demo)" only, with Logo position where the garment has more than one (Chest / Centre chest); preview summary "{garment} in {colour} with the DONY logo · {position}"; link "Design a uniform with your logo" → `/catalog` | Yes | The visitor cannot upload a logo here (removed 2026-12-22); their own logo is added in S20 after choosing a product. Loaded when the visitor scrolls near. The lead text says "from 10 pieces". |
| 10 | Next step cards | Links | "01 · Design it yourself — Choose from the catalogue" → `/catalog`; "02 · Let Dony help — Talk to the uniform team" with the public phone number → `/contact` | Yes | Public routes. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Default | All sections in the selected language. | Page opened |
| Reduced motion | Sections appear without scroll-driven animation. | `prefers-reduced-motion` |
| Signed in | Same page; the header adds My designs, My orders and the account menu. | Customer session |

If the configuration cannot be read, the fallback contacts are shown; images load lazily.

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Design your uniform / Browse the catalogue | Activate | Navigate. | S14 |
| 2 | Contact us | Activate | Navigate. | S03 |
| 3 | 360° display, studio, carousel, belief arrows | Drag, click, arrow keys | Update the preview in the browser only. | S01 |
| 4 | Language toggle (header) | Activate | Switch English / Vietnamese and reload in that language. | S01 |
| 5 | Design a uniform with your logo (studio) | Activate | Navigate. | S14 |

Portal: Guest and all authenticated roles. Route: `/`.

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | The page shows no product price, stock, order or account data. | MFG-04 FR-001 |
| SR-002 | The phone, address and email on this page and in the footer come from System configuration (S49); an empty public email hides it, and built-in fallback values are shown when the configuration cannot be read. Opening hours, social links, Zalo, map, website, the additional overseas phone and secondary emails with their labels are fixed page content. | MFG-12; owner answers 2026-12-22 (C-07) |
| SR-003 | The studio shows only the DONY demo logo; it has no logo upload, so no visitor file is read or sent. | Implementation |
| SR-004 | Use only Dony's own photos and facts; do not invent company facts. | Project baseline |

### Acceptance scenarios

1. `/` renders the hero, the five chapters and the next-step cards in the language chosen in the header.
2. "Design your uniform" opens S14; "Contact us" opens S03.
3. Choosing a garment and colour in the 360° display or studio changes only the preview; "Design a uniform with your logo" opens S14.
4. No About link and no flexible-order promotion appear.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/FR-001 | Bilingual storytelling Home page with public Home / Catalog / Contact navigation. |


## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No unresolved screen behavior questions remain; routes, fields, permissions, and defaults are resolved in this specification and its linked module requirements. | No | Resolved |
| 2 | The "Make yours" lead text (EN and VI) still says the minimum is 30 pieces, while the hero, factory facts and Contact now say 10 (owner answer to C-06). Fix the wording to 10? | No | Closed 2026-12-22: the text now says 10 (spec-sync C-34) |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, forbidden, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
- [ ] No unresolved screen-level decisions remain (open question 2).
