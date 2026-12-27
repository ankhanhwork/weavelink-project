# Screen Spec: S22 Product Mockups

| Field | Value |
|---|---|
| Screen ID | `S22` |
| Screen name | Product Mockups |
| Actor | Customer owner |
| Priority | Should (MVP) |
| Belongs to module | [MFG-05](../specs/spec-MFG-05.md) |
| Route | `/designs/new?product_id={id}&mode=mockups` |
| Mockup image | img/S22-01-product-mockups.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22; spec sync 2 (2026-12-22, Claude for Long): 3D models for every style with a turntable set; owner answers 2026-12-22 (C-08) |


## 1. Purpose

**Shown when:** The Customer switches S20 to the "Mockups" mode. The current draft is shown on the garment (MFG-05 FR-015):

- **3D model** for every style with a turntable set (since 2026-12-22: crew-neck T-shirt, sports top, fold-over and band-collar polo, short- and long-sleeve office shirt, workwear shirt, uniform jacket, windbreaker, reflective vest, apron and baseball cap): drag or use the slider/arrow keys to turn 360°, plus four "Shaped" views (Front, Back, Left side, Right side · Shaped). The apron and cap print on the front only; the reflective vest shows its two silver bands; only the fold-over polo has separately coloured collar and cuffs. Prints are pressed only onto the outward-facing cloth. Artworks are locked by default; unlocking one lets the Customer drag or resize it on the model.
- **360° photos** for a style with a spin photo set but no 3D model (since 2026-12-22 every style with a spin set also has a model).
- **Calibrated photos** for other styles ("Deterministic 2D photo mockup: appearance only, not colour, size, fit or manufacturing proof. No AI request."). Polo collar and cuff colours are shown on these photos too.

**The user leaves this screen when:** They switch to Design or Try on, or save from the header.

## 2. Mockup

![S22 screen mockup](img/S22-01-product-mockups.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Viewer | 3D canvas or photo stage | "Loading 3D model" / "Loading 360° photos" / "Loading mockup photos" | Yes | Appearance only. |
| 2 | Turn controls | Slider and buttons | "Turn angle", "Turn 15° clockwise/anticlockwise", "Play 360° spin" / "Stop 360° spin" | Yes | Keyboard operable. |
| 3 | Shaped views | Buttons | Front / Back / Left side / Right side · Shaped | 3D styles | — |
| 4 | Zoom | Buttons | Zoom in / Zoom out | No | — |
| 5 | Download PNG | Action | "Download PNG of this view" | No | Browser only. |
| 6 | Download approval PDF | Action | Two-page approval PDF of the design | 3D/spin styles | "Could not create the PDF. Try again." on failure. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Not ready | "Mockup photos for this product are not ready yet. Your design is saved and can still be ordered." | No templates |
| Failed | "The 3D model failed to load." / "Spin photos failed to load." / "Garment rendering failed." with "Retry preview" | Load error |
| Changed | "Artwork changed. Reopen the preview to load its current image." | Draft changed |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Turn / Shaped view | Activate | Redraw the view. | S22 |
| 2 | Unlock artwork and drag | Drag | Update the draft placement. | S22 |
| 3 | Design / Try on tab | Activate | Switch mode. | S20 / S23 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Mockups are illustrations, not colour, size or fit proof; no AI request is made. | MFG-05 FR-015 |

### Acceptance scenarios

1. For a polo the 3D model turns 360° and shows four Shaped views; the approval PDF downloads with two pages.
2. For a style without templates the "not ready yet" message appears and ordering still works.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-05/FR-015 | 3D/photo mockups, 360° turn, Shaped views and approval PDF. |

## 8. Responsive and accessibility notes

Follow S20: 360px through desktop, navy/gold Dony storefront shell, labelled keyboard-operable tabs/buttons, visible focus and aria-live progress/errors. On narrow screens stack panels; make thumbnails horizontally scrollable and keep primary controls reachable. Text contrast >=4.5:1; controls >=24px. Images have descriptive alt text; alpha comparisons use a labelled checkerboard. Modal focus is trapped and restored to its trigger. Do not use colour alone for status.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | Remaining screen behavior decisions? | No | Resolved by MFG-05 and the user-approved add-on scope. |

## Completion checklist

- [x] Route, actor, module, priority and illustrative image identified.
- [x] Fields, actions, ownership, validation and session boundaries defined.
- [x] Loading/error/retry/conflict/success states and navigation defined.
- [x] Acceptance scenarios and accessibility requirements defined.
