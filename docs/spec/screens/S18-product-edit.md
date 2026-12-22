# Screen Spec: S18 Product Edit

| Field | Value |
|---|---|
| Screen ID | `S18` |
| Screen name | Product Edit |
| Actor | Sales Admin |
| Priority | Should (MVP) |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/admin/products/{product_id}/edit?from={list url}` |
| Mockup image | img/S18-01-product-edit.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22; spec sync 2 (2026-12-22, Claude for Long): product content language |


## 1. Purpose

**Shown when:** A Sales Admin opens a product from S16. The page is the shared product editor ("Edit product", "Edit how this product is sold, printed and produced.") with the same six tabs as S17, loaded with the current version.

**The user leaves this screen when:** They go back to products, or open the Printing tab directly through S19.

## 2. Mockup

![S18 screen mockup](img/S18-01-product-edit.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "Catalog / Products / Edit", product name, status badge, "Version {n} · Made to order" | Yes | — |
| 2 | Tabs | Tabs | Basics, Pricing, Sizes colours fabrics, Printing, Images, Production — fields as S17, including the Vietnamese / English product content (the saved English copy is carried into each new version) | Yes | Same validation as S17. |
| 3 | Catalog preview | Panel | "How the product appears in the catalog." with the selected cover; the heading shows the English name when the staff language is English and an English name exists | Yes | — |
| 4 | Save changes | Action | Save with `expected_version`; a Published product stays Published | Yes | 409 `VERSION_CONFLICT` offers "Reload current version" ("Reload authoritative data and discard unsaved edits?"). |
| 5 | Publish / Hide / Archive | Actions | By status, as on S16 | Conditional | Confirmation. |
| 6 | Delete draft permanently | Action | Only never-published unused Drafts | Conditional | Confirmation "Permanently delete this never-published Draft?". |
| 7 | Back to products | Link | S16 with `from` | Yes | Unsaved-changes guard. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading product…" | Read pending |
| Not found | Error with Retry / Back | Unknown product |
| Saved | Version increases; message. | Save succeeds |
| Conflict | Reload current version. | 409 |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Save changes | Activate | Save a new version; designs saved on the old version become "Product updated" (MFG-05 BR-015). | S18 |
| 2 | Status actions | Confirm | Change status. | S18 / S16 after delete |
| 3 | Back to products | Activate | Navigate. | S16 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Sales Admin only; every save checks the expected version. | MFG-04 |

### Acceptance scenarios

1. Saving with a stale version returns 409 and offers to reload.
2. Saving a Published product increases its version and keeps it Published.
3. Delete draft permanently is not offered for a product that was ever published.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/FR-004..FR-011 | Edit, version and change the status of a product. |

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
