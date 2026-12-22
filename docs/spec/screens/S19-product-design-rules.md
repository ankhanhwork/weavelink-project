# Screen Spec: S19 Product Design Rules

| Field | Value |
|---|---|
| Screen ID | `S19` |
| Screen name | Product Design Rules |
| Actor | Sales Admin |
| Priority | Could (MVP) |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/admin/products/{product_id}/design-rules` (the product editor opened on the Printing tab) |
| Mockup image | img/S19-01-product-design-rules.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22; spec sync 2 (2026-12-22, Claude for Long): print area to the hem and Print boundary |


## 1. Purpose

**Shown when:** A Sales Admin opens design rules for a product. The page is the S18 editor opened on the Printing tab. The printable surface of each garment side comes from a calibrated 2D template (photo frame with millimetre size per garment size); the Sales Admin only draws **no-print zones** on it. These zones are stored as a versioned print-zone set and checked when a customer designs, saves and orders (MFG-04 BR-007, MFG-05 FR-022, BR-013).

**The user leaves this screen when:** They save or go back to products.

## 2. Mockup

![S19 screen mockup](img/S19-01-product-design-rules.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Print options | List | PrintMethod / PrintSide options with labels and surcharges | Yes | As S17. |
| 2 | Garment surface | Selector | "Select a calibrated surface for each garment side." per side (Front, Back, …), "Add garment surface", "Select calibrated template" | Yes | Template must exist for the sub-category. |
| 3 | Garment surface by size (mm) | Read-only | Calibrated surface width × height in mm with origin marker | Yes | From the template. Since 2026-12-22 the print areas of the 12 Published products reach close to the hem (MFG-04 BR-007). |
| 4 | Drawn print shapes (no-print zones) | Drawing canvas | Tools: Select / edit, Rectangle and other shapes; Name; Line thickness (mm); Delete shape; Fit to view; "Start from machine proposal" / "Reset to machine proposal"; note "This side uses the garment style's standard exclusions." when none are drawn | No | Shapes stay inside the surface; saved with the product version. A stored garment outline ("Print boundary") limits where artwork may be placed (MFG-05 BR-016). |
| 5 | Save changes | Action | Save with `expected_version` | Yes | 409 on a stale version. The stored "Print boundary" outline of each side (MFG-04 BR-007) is not shown here and is kept unchanged when the zones are saved. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| No template | Prompt to select a calibrated template | Side without template |
| Machine proposal | Proposed zones ready to edit | "Start from machine proposal" |
| Saved | New print-zone version | Save succeeds |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Draw / edit shapes | Drag | Update the zone set in the editor. | S19 |
| 2 | Save changes | Activate | Store a new print-zone version for new designs; approved design snapshots keep their old geometry. | S19 |
| 3 | Back to products | Activate | Navigate. | S16 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | No-print zones are enforced at Design, Save and order creation for new designs; earlier approved snapshots keep their geometry. | MFG-05 FR-022, BR-013 |
| SR-004 | Artwork must also stay inside the side's stored "Print boundary" outline when one exists; only an allow shape with that label is enforced, so designs saved on earlier product versions keep their own limits. | MFG-04 BR-007, MFG-05 BR-013 |

### Acceptance scenarios

1. A zone drawn on the Front side blocks artwork placed over it on S20 and blocks Save and order creation.
2. Saving with a stale version returns 409.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/BR-007 | Calibrated surface plus no-print zones. |
| MFG-05/FR-022 | No-print zones checked in design, save and order. |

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
