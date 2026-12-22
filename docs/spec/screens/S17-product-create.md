# Screen Spec: S17 Product Create

| Field | Value |
|---|---|
| Screen ID | `S17` |
| Screen name | Product Create |
| Actor | Sales Admin |
| Priority | Should (MVP) |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/admin/products/new?from={list url}` |
| Mockup image | img/S17-01-product-create.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22; spec sync 2 (2026-12-22, Claude for Long): product content language |


## 1. Purpose

**Shown when:** A Sales Admin chooses "Create product" on S16. The page is the shared product editor in "New product" mode. A product is saved as a Draft at any time; publishing requires every item of the publish checklist.

**The user leaves this screen when:** They save (the product then opens in S18), publish, or go "Back to products" (S16, with the `from` filters). Leaving with unsaved changes asks for confirmation and offers to save.

## 2. Mockup

![S17 screen mockup](img/S17-01-product-create.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

The editor has six tabs; each tab lists its own fields.

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "Catalog / Products / New", "New product", status line "Will be saved as Draft · Made to order" | Yes | — |
| 2 | Basics tab | Fields | "Product content language" choice Tiếng Việt / English, then Product name, Description, Curated keywords, Garment subtype, Collar style, Sleeve style in the chosen language; SKU, Category → Sub-category (from S52), Branch, Audience (Unisex / Men / Women), Industries. Category, branch, sub-category, industry and material names are shown in the staff language (S52 English names when English) | Name (Vietnamese), SKU, sub-category, branch to publish | SKU unique; category codes allowlisted. The English copy is optional (MFG-04 BR-021): name ≤120, description ≤10000, keywords ≤2000, subtype ≤120, collar and sleeve style ≤60 characters; an error on an English field opens the Basics tab with English selected. |
| 3 | Pricing tab | Fields | Base unit price (VND), MOQ (total garments), Per-order capacity (garments), optional unit cost, Quantity tiers (Add tier / Remove tier: from–to and customer price per garment) | Yes to publish | Whole numbers in VND; MOQ 10..capacity (MFG-04 BR-002); tiers default to 10–49 / 50–99 / 100–299 / 300–499 at 100 / 95 / 90 / 85 %; with a unit cost every tier keeps at least a 30 % margin (BR-018). |
| 4 | Sizes, colours, fabrics tab | Fields | Sizes, colours, materials with per-garment surcharges, colours per fabric ("No colour library for this fabric yet.") | Yes to publish | At least one size, colour and material. |
| 5 | Printing tab | Fields | Print options (PrintMethod / PrintSide with label and surcharge; Add option / Remove option), Print areas: a calibrated 2D template per garment side and drawn no-print shapes (see S19) | Print options to publish | Surcharges are integers. |
| 6 | Images tab | Upload | Up to five PNG/JPEG/WebP images, at most 10 MiB each, one marked Cover | At least one validated image to publish | "Remove an existing selected image before adding more than five." |
| 7 | Production tab | Fields | "Production flexibility (MFG-10)": enable flexible production terms, small-order maximum, garment production type key, daily capacity per material | No | Used by MFG-10 Batch (MFG-04 "Production fields used by MFG-10 Batch"). |
| 8 | Your selections / Publish checklist | Side panel | MOQ / capacity, sizes, materials; checklist items such as "At least one quantity tier", "At least one validated image"; "The server validates all fields when saving or publishing." | Yes | — |
| 9 | Save draft / Save and publish | Actions | "Saving…" while pending | Yes | Idempotency key; retry reuses the same key ("Save failed. Retry uses the same key."). |
| 10 | Back to products | Link | S16 with `from` | Yes | Unsaved-changes guard. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| New | Empty fields, "Untitled draft", "SKU pending", "Category pending". | Page opened |
| Field errors | Messages under fields; the tab with errors is marked. | 422 |
| Saved | Product opens in S18 as Draft. | Save succeeds |
| Published | Product opens in S18 as Published. | Publish succeeds |
| Upload failed | "Image transfer failed. Select the files to retry." | Upload error |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Save draft | Activate | Create the Draft product (version 1). | S18 |
| 2 | Save and publish | Activate | Create and publish if the checklist passes. | S18 |
| 3 | Back to products | Activate | Navigate (guard if dirty). | S16 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Sales Admin only. | MFG-04 |
| SR-004 | Prices are catalogue reference prices; the official price is the quote (MFG-06). | MFG-04 BR-002 |

### Acceptance scenarios

1. A Draft can be saved with only a name; publishing with a missing checklist item returns 422 and names the missing items.
2. A tier below a 30 % margin over the entered unit cost is rejected.
3. A sixth image is refused; a file over 10 MiB is refused.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/FR-004..FR-008 | Create and validate a product, images, prices and options. |
| MFG-04/BR-002, BR-018 | MOQ, capacity and margin rules. |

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
