# Screen Spec: S28 My Sales Pipeline (Sales)

| Field | Value |
|---|---|
| Screen ID | `S28` |
| Screen name | My Sales Pipeline (Sales) |
| Actor | Sales |
| Priority | Could (MVP) |
| Belongs to module | [MFG-08](../specs/spec-MFG-08.md) (Sales pipeline, CRM); MFG-05 design data and MFG-06 order status are projected read-only. |
| Route | `/consultant/pipeline?model=&view=board\|list&q=&order_status=&product=&from=&to=&stage=&period=&awaiting=&due_missing=&page=`. Opening a card goes to `/consultant/pipeline/case/{id}` (S54); a quote request without a lead opens `/consultant/pipeline/quote/{id}`. |
| Mockup image | img/S28-01-sales-pipeline.png (Board); img/S28-02-pipeline-list.png (List); img/S28-03-lead-design-discussion.png (lead case page S54, Design tab) |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Updated in spec sync 2 (code `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long)): same work columns, quote cards and move rules as S27. |


## 1. Purpose

**Shown when:** A Sales opens Sales Pipeline from the staff menu (also the staff home for this role). It uses the same board as [S27](S27-admin-sales-pipeline.md) but shows only the leads assigned to this Sales, their orders and their large-order quote requests.

**The user leaves this screen when:** They open a case ([S54](S54-sales-case-page.md)), follow a staff-menu link, or sign out.

## 2. Mockup

![S28 screen mockup](img/S28-01-sales-pipeline.png)

![S28 List view](img/S28-02-pipeline-list.png)

![S28 lead case page for Sales (S54), Design tab](img/S28-03-lead-design-discussion.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence. These images show the board and case page before the redesign in code `c153acbc` and are out of date.

## 3. Element inventory

### 3.1 Data scope

Only leads whose current owner is this Sales, the orders of those leads and their quote requests. Unassigned Lead In cards and other Sales' leads never appear. A case reassigned away disappears at the next refresh; opening it shows "This lead is not in your scope (it may have been reassigned)…".

### 3.2 Columns

The same seven work columns as [S27](S27-admin-sales-pipeline.md) section 3.1: Lead (Not contacted, Contacted), Design (To assess, Designing, Waiting for the customer), Quotation (No price requested yet, Waiting for Dony to quote, Quoted), Contract & deposit (Sample, Contract and deposit), Production and delivery (Production, Delivering, Awaiting payment), Completed and Lost. Columns are worked out from the stored stage, the order status, the design request state and the quote request (MFG-08 section 5.5). The Lead column holds only this Sales' Assigned and Contacted leads.

### 3.3 Top bar, Board and List

Same as S27 section 3.2, with these differences: the header says "Your assigned leads and orders."; there is no "+ Add lead", no Owner filter, no Assign, no "Resend link" and no bulk selection. Quote cards are shown for this Sales' customers, but only the Sales Admin can send a price.

### 3.4 Moving and closing

Same as S27 section 3.6 (drag to Lead, Design, Quotation or Lost; Move dialog; "This card cannot go there"; Mark as lost), limited to this Sales' own leads. A Sales cannot move cards in Lead In and cannot reopen a closed lead.

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading pipeline…" | First read |
| Empty | "No cases" / "No cases match these filters." | No cards |
| Auto-refresh | Every 15 s while visible; pauses after 5 minutes without input | Changes by other staff |
| Session expired | Redirect to `/staff/login?return_to=…&reason=expired` (`reason=unsaved` when a command was not saved) | 401 |
| Move refused | "This card cannot go there" dialog | Disallowed drop |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Card / row / "Open case" | Click | Open the case page | S54 |
| 2 | Drag or Move | Drop on a column | Lost dialog, move with gates, or refusal | S28 |
| 3 | Tabs, filters, view | Change | URL query updates | S28 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | The server limits every read and command to the Sales' current assignments; other cases return 404. | MFG-08 FR-005, BR-003 |
| SR-004 | Moves and gates are the same as S27 SR-003 to SR-006. | MFG-08 BR-006, BR-007, BR-009, BR-010 |
| SR-005 | A Sales sees quote requests of their own leads only and cannot price them. | MFG-08 BR-013 |

### Acceptance scenarios

1. A lead reassigned to another Sales disappears from this board at the next refresh.
2. The Sales logs an interaction on S54, then moves the card from Lead › Not contacted to Lead › Contacted.
3. Dragging an order card is refused.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-08/FR-005 | Own pipeline. |
| MFG-08/FR-008 | Moves, gates and Closed Lost. |
| MFG-08/FR-009 | Opens the case page S54. |
| MFG-08/FR-011 | Shows the Sales' quote requests (read only). |

## 8. Responsive and accessibility notes

Support 360px through desktop. On narrow screens the board scrolls horizontally and the List view uses a labelled horizontal-scroll table. Moving does not depend on drag-and-drop: the case page stage bar (S54) offers every move, and the List row menu offers Mark as lost. The board and the List table are labelled, keyboard-focusable scroll regions. Badges and overdue states carry text, not only colour. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Confirm Mark as lost; disable duplicate submit while pending; enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | Unclassified and unassigned leads are Sales-Admin-only and never reach S28. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Stages, board, list, filters and Sales scope are documented.
- [x] Loading, empty, refused-move, expired-session and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
