# Screen Spec: S32 Production Terms (legacy)


| Field | Value |
|---|---|
| Screen ID | `S32` |
| Screen name | Production Terms (legacy) |
| Actor | Customer |
| Priority | Could |
| Belongs to module | [MFG-10](../specs/spec-MFG-10.md) |
| Route | `/orders/merge/terms` (redirects to `/orders` since 2026-12-22; the spec previously said `/merge-terms`; that route does not exist) |
| Mockup image | img/S32-01-production-terms.png |
| Status | Removed from the website by owner decision 2026-12-22; kept for traceability (spec-sync C-02). Updated 2026-12-22 by Claude (spec sync 2, for Long). |


## 1. Purpose

> **Current website (2026-12-22):** the Production terms page no longer exists. `/orders/merge/terms` redirects on the server to `/orders` (S34), with any query string ignored. The Batch terms are shown as the Batch policy on [S31](S31-production-option.md). The sections below describe the retired v4 page and are kept only for traceability. Do not build them.

**Shown when (retired):** Someone opens `/orders/merge/terms` directly. The page shows read-only "Production terms" for the flexible production demo policy `MFG10-v4-demo`. Viewing it records no consent. The current batch choice ([S31](S31-production-option.md)) shows its own Batch policy and does not link here.

**The user leaves this screen when:** They choose "Back to production choice" (to S31 when a valid `quote_id` is given, otherwise `/orders`) or the breadcrumb.

## 2. Mockup

![S32 screen mockup](img/S32-01-production-terms.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Breadcrumb and heading | Heading | "My orders / Choose production option / Production terms"; "Production terms"; "Read-only terms for flexible production demo policy MFG10-v4-demo." | Yes | — |
| 2 | Terms | Sections | Discount (5% of merchandise, capped at 250,000 VND); Production timeline (wait up to 7 working days, then 8–14 working days); Readiness requirement; Admin approval & order handling | Yes | Static text. |
| 3 | Demo policy box | Aside | Standard orders keep the 7-calendar-day commitment; other customers' data is never shown; classroom trial terms | Yes | — |
| 4 | Back to production choice | Link | S31 with the validated `quote_id`, `design_id`, `journey_id`; otherwise `/orders` | Yes | Invalid ids are dropped. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Removed (current) | My orders (S34); no terms page is shown | Any visit to `/orders/merge/terms` (server redirect) |
| Default (retired) | Static terms | Page load |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Back to production choice | Activate | Navigate | S31 / S34 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Viewing the terms never records consent. | MFG-10 FR-002 |

### Acceptance scenarios

1. Opening `/orders/merge/terms`, with or without a query string, lands on `/orders`.
2. (Retired page) Opening the page with an invalid `quote_id` made the back link go to `/orders`.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-10 | None: legacy v4 terms retired by v5.0; the page was removed 2026-12-22. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | Should `/orders/merge/terms` be removed or changed to show the Batch policy? See C-02 in `docs/build/spec-sync.md`. | No | Resolved 2026-12-22: removed; the route redirects to `/orders`. |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
