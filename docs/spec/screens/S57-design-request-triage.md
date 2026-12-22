# Screen Spec: S57 Design Request Triage

| Field | Value |
|---|---|
| Screen ID | `S57` |
| Screen name | Design Request Triage |
| Actor | Sales Admin |
| Priority | Could (DBIZ3) |
| Belongs to module | [MFG-05](../specs/spec-MFG-05.md) |
| Route | `/admin/design-requests?request_id=&page=` |
| Mockup image | img/S57-01-design-request-triage.png |
| Status | New screen spec 2026-12-22 (spec-sync step 2), written from the current website; whether this page stays official is open (spec-sync C-05). Updated in spec sync 2 (code `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long)): `?request_id=` shows the customer cancellation banner with "Confirm payment and cancel". |


## 1. Purpose

**Shown when:** A Sales Admin follows "Review design request" from the case page (S54; shown only for a design request that is not linked to a lead) or a notification. The "Cancellation fee paid" and "Customer cancelled" notifications of a design request open `/admin/design-requests?request_id={id}`, which shows that request's cancellation banner above the list. The page ("Design support / Admin triage", "Design requests") lists Customer design requests so the Sales Admin can start the review and assess complexity. "Submitted requests require verified Customer linkage and classification in the Sales pipeline before assessment or assignment." The same assessment is also available to the lead's Sales owner on the case page from Design & Spec Alignment (MFG-05 FR-007), so this page overlaps the case page (C-05).

**The user leaves this screen when:** They follow the staff menu or go back to the case.

## 2. Mockup

![S57 Design request triage](img/S57-01-design-request-triage.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Filters | Search, select | "Search requirements on this page", status (All statuses, Submitted, UnderReview, FeeProposed, …), Clear filters | No | — |
| 2 | Requests table | Table | Customer design request, Submitted, Requested deadline, Requirements, Status, Actions | Yes | Sales Admin only. |
| 3 | Start review | Action | Submitted → UnderReview | Conditional | Lead must be classified. |
| 4 | Approve Simple (0 VND) | Action | Assessment rationale (1–500 characters) | Conditional | UnderReview. |
| 5 | Propose Complex fee | Action | Fee in VND (suggested from system configuration, default 200,000; editable) and rationale | Conditional | Integer 1..9,999,999,999. |
| 6 | Reject | Action | Rejection reason (1–500 characters) | Conditional | — |
| 7 | Admin notices committed | Status | Confirmation after an action | Conditional | — |
| 8 | Customer cancellation banner | Banner (with `request_id`) | "Cancellation waiting for your confirmation", the fee paid (simulated) and the reason, with "Confirm payment and cancel" (confirmation "Confirm that the fee was received? The cancellation cannot be undone."); after confirming or when no fee was due: "Cancelled by the customer" | Conditional | Sales Admin. Owner decision 2026-12-22 (C-10): the request is cancelled only after the fee is confirmed (MFG-06). |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading requests…" | Read pending |
| Empty | "No matching requests." | No row |
| Error | Message with Retry or "Staff sign in" | Error / 401 |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Start review / Approve / Propose / Reject | Activate | Change the request status (MFG-05 BR-002) and notify the Customer in the app. | S57 |
| 2 | Confirm payment and cancel | Confirm | Accept the paid cancellation; the design request becomes Cancelled; the page reloads. | S57 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Assessment follows MFG-05 FR-007 and BR-002; an unclassified lead cannot be assessed. | MFG-05 |

### Acceptance scenarios

1. Approving Simple sets fee 0 and status Approved; proposing Complex sets FeeProposed with the entered fee.
2. A Sales user gets 403.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-05/FR-007, FR-009 | Review and assess design requests. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | Is this page still official now that the case page offers the same assessment to the Sales owner? (spec-sync C-05) Since 2026-12-22 it also receives the design-request cancellation notifications and confirms paid cancellations, which the case page also does. | No | Open |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
