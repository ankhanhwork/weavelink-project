# Screen Spec: S57 Design Request Triage

| Field | Value |
|---|---|
| Screen ID | `S57` |
| Screen name | Design Request Triage |
| Actor | Sales Admin (redirect only) |
| Priority | Could (DBIZ3) |
| Belongs to module | [MFG-05](../specs/spec-MFG-05.md); content now on the [MFG-08](../specs/spec-MFG-08.md) case page |
| Route | `/admin/design-requests?request_id=` redirects to that request's case page (S54); without an id, to the Sales Pipeline |
| Mockup image | img/S57-01-design-request-triage.png |
| Status | Merged into S54 by owner decision 2026-12-22; no page of its own, the route only redirects. Kept for traceability; owner answers 2026-12-22 (C-05). |


## 1. Purpose

> **Current website (2026-12-22):** this screen is merged into the case page ([S54](S54-sales-case-page.md), Design service tab). Assessment, rejection, fee change, due date and "Confirm payment and cancel" for a design request happen there; this file only records the redirect. Do not build a separate page.

**Shown when:** A Sales Admin opens an old link or notification to `/admin/design-requests`. The route has no page of its own; with `?request_id=` it redirects to that request's case page, without an id to the Sales Pipeline ([S27](S27-admin-sales-pipeline.md)).

**The user leaves this screen when:** The redirect completes.

## 2. Mockup

![S57 former design request triage page](img/S57-01-design-request-triage.png)

The image shows the removed triage page and is kept only as history.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Redirect | Server redirect | `/admin/design-requests?request_id={id}` redirects to `/admin/pipeline/case/{id}`; without an id, to `/admin/pipeline` | Yes | Access checks of the target page apply. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Redirect | The case page or the Sales Pipeline | Any request |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Route | Open | Redirect | S54 / S27 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Assessment on the case page follows MFG-05 FR-007 and BR-002; an unclassified lead cannot be assessed. | MFG-05 |

### Acceptance scenarios

1. Opening the route with a request id shows that request's case page.
2. Opening the route without an id shows the Sales Pipeline.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-05/FR-007, FR-009 | Review and assessment, now served by S54. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | Is this page still official now that the case page offers the same assessment? Owner answers 2026-12-22 (C-05): removed from the website and merged into S54. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
