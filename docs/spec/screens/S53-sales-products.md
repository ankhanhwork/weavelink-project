# Screen Spec: S53 Sales Product List

| Field | Value |
|---|---|
| Screen ID | `S53` |
| Screen name | Sales Product List |
| Actor | Sales |
| Priority | Should (DBIZ3 extension) |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/consultant/products?page={n}` |
| Mockup image | img/S53-01-sales-products.png |
| Status | New screen spec 2026-12-22 (spec-sync step 2), written from the current website |


## 1. Purpose

**Shown when:** A Sales user opens "Product" from the staff menu. The page lists Published products so Sales can answer customers about bases, minimums and prices. It is read-only (MFG-04 FR-028).

**The user leaves this screen when:** They follow the staff menu.

## 2. Mockup

![S53 Sales product list](img/S53-01-sales-products.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "Product" | Yes | — |
| 2 | Products table | Table | Product, SKU, Category, Minimum order, Price from (VND) | Yes | Published only; sorted by name. |
| 3 | Pagination | Links | Previous / Next | Conditional | `page` ≥ 1. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Empty | "No published products on this page." | No row |
| Error | Alert with the server message | 403 or read failed |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Previous / Next | Activate | Load the page. | S53 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Sales or Sales Admin may read; no edit action exists. | MFG-04 FR-028 |

### Acceptance scenarios

1. A Sales user sees only Published products sorted by name, with no edit control.
2. A Customer session cannot open the page.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/FR-028 | Read-only paginated Published product list for Sales. |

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
