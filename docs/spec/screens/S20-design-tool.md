# Screen Spec: S20 Product Design Tool

| Field | Value |
|---|---|
| Screen ID | `S20` |
| Screen name | Product Design Tool |
| Actor | Customer owner |
| Priority | Must (MVP) |
| Belongs to module | [MFG-05](../specs/spec-MFG-05.md) |
| Route | `/designs/new?product_id={id}[&design_id={id}][&mode=design\|mockups\|try-on][&return_to=…]` |
| Mockup image | img/S20-01-design-tool.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22; spec sync 2 (2026-12-22, Claude for Long): print boundary, Quick placement avoids zones, file check before ordering |


## 1. Purpose

**Shown when:** A signed-in Customer chooses "Customize this product" on S15, reopens a saved design from S25, or edits a design from the order form ("Save and return to order"). Guests are sent to S05 with `return_to`. The workspace places artwork on the real print surface of a Published product and saves immutable design versions. Three modes share one draft: **Design** (this screen), **Mockups** (S22) and **Try on** (S23).

**The user leaves this screen when:** They Save (stay in the editor with the new version), choose "Save & order" (file check, then S30), "Save and return to order" (back to S30), or "Back to product" (S15). Leaving with unsaved changes asks for confirmation.

## 2. Mockup

![S20 screen mockup](img/S20-01-design-tool.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header | Breadcrumb, mode tabs | "My designs › Product"; Design modes: Design, Mockups, Try on; draft state "Unsaved draft" / "Unsaved changes" | Yes | — |
| 2 | Product options | Selectors | Fabric ("Choose fabric"), Colour, Print method (with "Logo colours", "Unlimited colours", "Gradients"), side tabs (Front, Back; for polo also Left sleeve / Right sleeve), polo Collar colour and Sleeve cuff colour ("Same as body" or a fabric colour) | Yes | Current Published rules; stale rules → `STALE_PRODUCT`, "Reload current rules". "Sizes and quantities are chosen when you order." |
| 3 | Tools panel | Panel (close/resize) | Upload ("Drop or choose files", "Use PNG/JPEG/WebP up to 10 MiB each.", Uploaded list with "Delete from Uploads"), Text (S20 text tool), Layers, Versions | Yes | Artwork MIME checked; at most 16 million pixels; "Place at most five artworks." |
| 4 | Text tool | Form | Type your text, Font (Arial, Georgia, Impact, …), Size (pt), Text colour, Bold/Italic/Underline, Alignment; "Add text" | No | Text is saved as an image, counts toward the five-artwork limit and cannot be edited as text after reopening. |
| 5 | Canvas | Print surface | Calibrated garment side with ruler, zoom in/out, centre target; click or drag an upload onto the garment to place it. Since 2026-12-22 the print area reaches close to the hem (MFG-04 BR-007) | Yes | "The artwork must stay on the garment.": artwork must stay inside the side's stored "Print boundary" outline, which is enforced but not drawn. Placing over a no-print zone (S19) is rejected. "This side has no printable area." when none. A design saved on an earlier product version keeps each artwork's distance from the centre line when reopened. |
| 6 | Quick placement | Buttons | Left chest, Centre chest, Right chest, Centre; "Keep current size" | No | Keeps the artwork size unless changed. If the preset lands on a no-print zone (pocket, placket), the artwork moves to the nearest free height in the same column. |
| 7 | Properties panel | Panel (close/resize) | Selected artwork: Position & size (mm), Logo size (larger/smaller), "Keep proportions", rotation (±15°), Lock artwork / Unlock, Remove background (S21), Restore original, "Remove from garment (Delete key)" | When an artwork is selected | Mockups' artworks are locked by default; a locked artwork cannot move. |
| 8 | Polo sleeves (pilot) | Side tabs and warning | Left/Right sleeve placements and collar/cuff colours; warning under 150 dpi | Polo only | Pilot: stored in the design configuration, not in order pricing or order checks (spec-sync C-08). |
| 9 | Download PNG | Action | "Download PNG of this side" | No | Browser only. |
| 10 | Save | Action | Save a new immutable design version | Yes | Idempotency key; `expected_version`; stays in the editor. "Unable to save. Your draft is retained." on failure. |
| 11 | Save & order | Action | Save, then open the file check dialog "Check your files before ordering" (element 14); "Continue to order" opens S30 with the new design | Yes | Same checks as Save plus no-print zones. |
| 12 | Save and return to order | Action | Shown when opened from S30 (`return_to`) | Conditional | Returns to S30 with the saved design. |
| 13 | Versions | List | Saved versions with time; "Discard unsaved changes and load this version?"; "Reopen latest version" | No | — |
| 14 | File check (dialog) | Modal | Opened by "Save & order", "Save and return to order" and S25 "Order" (`check=1`): Garment front and back views; "Logo files" with each logo's sides, pixel size and dpi at its largest print size, "Passed", or "This image is too small for its print size. Pixels needed across: {n}"; "Upload another file"; "Continue to order"; "Close" | Yes | Owner decision 2026-12-22: a logo the Customer uploaded with under 150 dpi blocks "Continue to order" ("A logo file does not meet the print standard yet."). The replacement must have the same shape (within 5 %, "The new logo must have the same shape as the one in your design."), takes the old logo's place and size and is saved as a new version. Dony-made artwork is not checked and cannot be replaced here. "This design has no logo file." when none. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading product rules." / "Checking current product rules" | Opening |
| Empty canvas | "Start with Upload or Text on the left." / "No artwork on this side yet. Use Upload to add one." | No artwork |
| Stale rules | "Product rules changed. Reload rules for review before previewing." with "Reload product rules" | Product version changed |
| Upload failed | "Artwork upload failed. Your draft is retained." | Upload error |
| Saved | New version listed; draft state cleared | Save succeeds |
| Session expired | "Sign in again" | 401 |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Upload / Text / Place | Activate | Add artwork to the current side (at most five in total). | S20 |
| 2 | Remove background | Activate | Open the dialog. | S21 |
| 3 | Mockups / Try on | Activate | Switch mode with the same draft. | S22 / S23 |
| 4 | Save | Activate | Save a version; stay. | S20 |
| 5 | Save & order | Activate | Save and open the file check; "Continue to order" opens the order form. | S20 → S30 |
| 6 | Back to product | Activate | Navigate (guard if dirty). | S15 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | At most five artworks per design; text counts as artwork. | MFG-05 US-1 |
| SR-004 | No-print zones are checked in the editor, on Save and on order creation. | MFG-05 FR-022, BR-013 |
| SR-005 | A self-design saved on an older product version must be saved again before ordering. | MFG-05 BR-015 |
| SR-006 | An uploaded logo under 150 dpi at its print size may be saved but cannot be ordered until replaced in the file check. | MFG-05 US-1 (owner decision 2026-12-22) |

### Acceptance scenarios

1. A guest opening S20 is sent to S05 and returns here after sign-in.
2. A sixth artwork is refused with "Place at most five artworks."
3. Artwork over a no-print zone is rejected; Save and Save & order return 422.
4. Save keeps the Customer in the editor and lists the new version; Save & order opens S30.
5. Text added with the text tool is listed as an image after reopening.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-05/FR-001..FR-003 | Workspace, validation and immutable saving. |
| MFG-05/FR-022 | No-print zones. |
| MFG-06/FR-001 | Save & order entry. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No unresolved screen behavior questions remain; routes, fields, permissions, and defaults are resolved in this specification and its linked module requirements. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, forbidden, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
- [x] No unresolved screen-level decisions remain.
