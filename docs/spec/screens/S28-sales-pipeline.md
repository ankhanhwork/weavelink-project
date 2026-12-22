# Screen Spec: S28 My Sales Pipeline (Sales)

| Field | Value |
|---|---|
| Screen ID | `S28` |
| Screen name | My Sales Pipeline (Sales) |
| Actor | Sales |
| Priority | Could (MVP) |
| Belongs to module | [MFG-08](../specs/spec-MFG-08.md) (Sales pipeline, CRM); MFG-05 design data and MFG-06 order status are projected read-only. |
| Route | `/consultant/pipeline?model=&view=board\|list&q=&order_status=&product=&from=&to=&stage=&period=&awaiting=&due_missing=&page=`. Opening a card goes to `/consultant/pipeline/case/{id}` (S54). |
| Mockup image | img/S28-01-sales-pipeline.png (Board); img/S28-02-pipeline-list.png (List); img/S28-03-lead-design-discussion.png (lead case page S54, Design tab) |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). |


## 1. Purpose

**Shown when:** A Sales opens Sales Pipeline from the staff menu (also the staff home for this role). It uses the same board as [S27](S27-admin-sales-pipeline.md) but shows only the leads assigned to this Sales and their orders.

**The user leaves this screen when:** They open a case ([S54](S54-sales-case-page.md)), follow a staff-menu link, or sign out.

## 2. Mockup

![S28 screen mockup](img/S28-01-sales-pipeline.png)

![S28 List view](img/S28-02-pipeline-list.png)

![S28 lead case page for Sales (S54), Design tab](img/S28-03-lead-design-discussion.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

### 3.1 Data scope

Only leads whose current owner is this Sales, and the orders of those leads. Unassigned Lead In cards and other Sales' leads never appear. A case reassigned away disappears at the next refresh; opening it shows "This lead is not in your scope (it may have been reassigned)…".

### 3.2 Stages

| # | Column | Cards shown | How a card gets there |
|---|---|---|---|
| 1 | Lead In | New leads and leads in Assigned. A red left edge means no Sales is assigned yet. | A first design request, a first order or Add lead (MFG-08 BR-012); Assign moves Lead In → Assigned. |
| 2 | Contacted | Leads after the first logged interaction | Move once an interaction is logged after the assignment. |
| 3 | Design & Spec Alignment | Leads whose design and quotation checklist are being agreed | Move from Contacted. |
| 4 | Proposal / Quotation | Leads with a complete lead profile and design readiness "Ready for quotation"; orders in AwaitingDigitalApproval / DigitalDesignApproved | Manual move with gates, or the order status. |
| 5 | Sample & Contract | Order cards only | Follows the order (sample, contract, deposit); never set by hand. |
| 6 | Closed Won | Order cards | Set by the system when the deposit is confirmed (MFG-08 BR-009). |
| 7 | Closed Lost | Leads closed with a reason | "Mark as lost" with a reason; cancelled orders. |

There is no Qualified stage. The board has no separate Assigned column.

### 3.3 Top bar, Board and List

Same as S27 section 3.2, with these differences: the header says "Your assigned leads and orders."; there is no "+ Add lead", no Owner filter, no Assign and no bulk selection.

### 3.4 Moving and closing

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Drag a card / "Move" | Drag-and-drop or button | Moves an open lead card to another column | No | Allowed only forward along Lead In → Assigned → Contacted → Design & Spec Alignment → Proposal / Quotation, or to Closed Lost. |
| 2 | "This card cannot go there" | Dialog | Reasons: "This card follows its order. It moves on its own as the order moves (design approval, sample, contract, deposit), so it cannot be dragged by hand."; "Closed Won is set by the system when the deposit is confirmed."; "Sample & Contract follows the order; it cannot be set by hand."; "A card cannot move back into Lead In."; "Cards only move forward."; "Assign this lead to a Sales first (use its Assign button)…" | — | Server re-checks every gate. |
| 3 | Mark as lost dialog | Dialog | Reason: No response, Price not accepted, Chose another supplier, Deadline not feasible, Below MOQ, Requirements changed, Duplicate, Other — internal decision; note (required for Other, up to 500 characters) | Reason required | MFG-08 BR-010. |

A Sales cannot move cards in Lead In and cannot reopen a closed lead.

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | Skeleton board | First read |
| Empty | "No cases in this stage" / "No cases match these filters." | No cards |
| Auto-refresh | Every 15 s while visible; pauses after 5 minutes without input | Changes by other staff |
| Session expired | Redirect to `/staff/login?return_to=…` | 401 |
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
| SR-004 | Moves and gates are the same as S27 SR-003 to SR-006. | MFG-08 BR-006, BR-009, BR-010 |

### Acceptance scenarios

1. A lead reassigned to another Sales disappears from this board at the next refresh.
2. The Sales logs an interaction on S54, then moves the card from Lead In (Assigned) to Contacted.
3. Dragging an order card is refused.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-08/FR-005 | Own pipeline. |
| MFG-08/FR-008 | Moves, gates and Closed Lost. |
| MFG-08/FR-009 | Opens the case page S54. |

## 8. Responsive and accessibility notes

Support 360px through desktop. On narrow screens the board scrolls horizontally and the List view uses a labelled horizontal-scroll table. Every card has a "Move" button, so moving does not depend on drag-and-drop. Badges and overdue states carry text, not only colour. "Design & Spec Alignment" is shown on one line. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Confirm Mark as lost; disable duplicate submit while pending; enforce idempotency on the server.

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
