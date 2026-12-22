# Screen Spec: S52 Product Categories

| Field | Value |
|---|---|
| Screen ID | `S52` |
| Screen name | Product Categories |
| Actor | Sales Admin |
| Priority | Should (DBIZ3 extension) |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/admin/products/categories` |
| Mockup image | img/S52-01-product-categories.png |
| Status | New screen spec 2026-12-22 (spec-sync step 2), written from the current website |


## 1. Purpose

**Shown when:** A Sales Admin opens "Categories" from S16. The page manages the catalogue tree: top-level categories (storefront tiles on S14) and their sub-categories, which products choose on S17/S18. Codes stay fixed and categories are never deleted, because products, model photos and print rules refer to them (MFG-04 FR-027, BR-020).

**The user leaves this screen when:** They follow the "Products" breadcrumb (S16) or the staff menu.

## 2. Mockup

![S52 Product categories](img/S52-01-product-categories.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | Breadcrumb "Catalog / Products / Categories", "Categories", explanation of top-level and sub-categories | Yes | — |
| 2 | Note | Text | "Codes stay fixed and categories are not deleted … A new sub-category has no Try on photos or machine print-area proposal until those are prepared." | Yes | — |
| 3 | Top-level card | Card | English name, Vietnamese name, code, order; Edit; add a sub-category | Yes | — |
| 4 | Sub-category table | Table | Sub-category (EN / VI), Code, Compare group, Price group, Products (count of products), Order, Edit | Yes | — |
| 5 | Category form | Inline form | Name (Vietnamese), Name (English), Code (new only; suggested from the English name), Order (0–999); sub-categories also Compare group (required) and Reference price group (T-shirt / polo, Shirt, Jacket, Protective top, Protective set, Trousers, Headwear or None) | Yes | Names 1..120 characters; code `[a-z][a-z0-9_]{1,39}`, unique (409 `DUPLICATE_CATEGORY`); invalid values 422 `INVALID_CATEGORY` with field errors. |
| 6 | Create / Save / Cancel | Actions | "Saving…" while pending | Yes | Sales Admin only. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading categories…" | Read pending |
| Error | Alert "{code}: {message}" | Read or save failed |
| Saved | Updated tree | Save succeeds |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Add / Edit | Activate | Open the inline form. | S52 |
| 2 | Create / Save | Submit | Create or update the category; the storefront uses it at once. | S52 |
| 3 | Products breadcrumb | Activate | Navigate. | S16 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | No delete action; codes cannot be changed after creation. | MFG-04 BR-020 |
| SR-004 | The compare group of a sub-category decides which products Dony AI may compare together. | MFG-04 FR-018, FR-019 |

### Acceptance scenarios

1. Creating a sub-category with a code already in use returns 409 `DUPLICATE_CATEGORY`.
2. A sub-category without a compare group is rejected.
3. A Sales user opening the page gets 403.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/FR-027 | Create and edit categories and sub-categories without deleting them. |
| MFG-04/BR-020 | Fixed codes, no delete. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | None. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
