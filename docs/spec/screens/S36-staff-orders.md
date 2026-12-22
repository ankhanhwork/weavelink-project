# Screen Spec: S36 Staff Order List

| Field | Value |
|---|---|
| Screen ID | `S36` |
| Screen name | Staff Order List |
| Actor | Sales Admin / Sales (redirect only) |
| Priority | Must (MVP) |
| Belongs to module | [MFG-06](../specs/spec-MFG-06.md), [MFG-07](../specs/spec-MFG-07.md); content now in [MFG-08](../specs/spec-MFG-08.md) screens |
| Route | `/admin/orders?q=&status=&from=&to=&product=&customer=&page=` redirects to the Sales Pipeline List view (`/admin/pipeline` or `/consultant/pipeline` by role) with the order filters (`status` → `order_status`, `customer` → `q`) |
| Mockup image | img/S36-01-staff-orders.png |
| Status | Merged into S27/S28 and S54 by owner decision 2026-12-22 (spec-sync C-04); no page of its own, the route only redirects. Kept for traceability (spec sync 2, code `1ae5be3d`, Claude (spec sync 2, for Long)). |


## 1. Purpose

> **Current website (2026-12-22):** this screen is merged into the Sales Pipeline Board and List views ([S27](S27-admin-sales-pipeline.md) / [S28](S28-sales-pipeline.md)). The staff order list is specified there; this file only records the redirect. Do not build a separate page.

**Shown when:** A staff user opens an old link to `/admin/orders`. The route has no page of its own any more; it redirects to the Sales Pipeline List view ([S27](S27-admin-sales-pipeline.md) / [S28](S28-sales-pipeline.md)), where the same order data and actions are shown.

**The user leaves this screen when:** The redirect completes.

## 2. Mockup

![S36 redirect destination: Sales Pipeline List view](img/S36-01-staff-orders.png)

The screenshot shows where `/admin/orders` lands: the Sales Pipeline List view. Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence. The image shows the List view before the redesign in code `c153acbc` and is out of date.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Redirect | Server redirect | `/admin/orders?q=&status=&from=&to=&product=&customer=&page=` redirects to the Sales Pipeline List view (`/admin/pipeline` or `/consultant/pipeline` by role) with the order filters (`status` → `order_status`, `customer` → `q`) | Yes | Target chosen from the staff role (`salesPipelinePath`). |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Redirect | The pipeline page | Any request |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Route | Open | Redirect | S27 / S28 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Access and scope are those of the target page; a Sales sees only their assigned cases. | MFG-08 |

### Acceptance scenarios

1. Opening the route redirects to the pipeline with the matching filters.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-06, MFG-07 | Order list and detail, now served by S27/S28 and S54. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | Keep this screen as a redirect or record it as merged into S27/S28/S54? Owner decision 2026-12-22 (C-04): merged into S27/S28; recorded here as merged. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
