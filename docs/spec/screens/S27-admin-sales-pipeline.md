# Screen Spec: S27 Sales Pipeline (Sales Admin)

| Field | Value |
|---|---|
| Screen ID | `S27` |
| Screen name | Sales Pipeline (Sales Admin) |
| Actor | Sales Admin |
| Priority | Could (MVP) |
| Belongs to module | [MFG-08](../specs/spec-MFG-08.md) (Sales pipeline, CRM); MFG-05 design data and MFG-06 order status are projected read-only. |
| Route | `/admin/pipeline?model=&view=board\|list&q=&order_status=&product=&from=&to=&stage=&period=&owner=&awaiting=&due_missing=&page=`. `/admin/orders` and `/admin/orders/{id}` redirect here (List view, or `?order={id}`). Opening a card goes to the case page S54. |
| Mockup image | img/S27-01-admin-sales-pipeline.png (Board); img/S27-02-pipeline-list.png (List); img/S27-03-assign-lead.png (Assign popup); img/S27-04-lead-admin-review.png (lead case page S54, Admin Reviews); img/S27-05-design-assessment.png (case page S54, design request assessment) |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Replaces the earlier detail-panel design: lead and order details now open on the case page S54. |


## 1. Purpose

**Shown when:** The Sales Admin opens Sales Pipeline from the staff menu (also the staff home for this role). One board holds every lead and order of Dony, for both customer types. The Sales Admin adds leads, classifies and assigns them, reassigns owners and moves or closes leads. Each Sales works the same records in [S28](S28-sales-pipeline.md).

**The user leaves this screen when:** They open a case ([S54](S54-sales-case-page.md)), follow a staff-menu link, or sign out.

## 2. Mockup

![S27 screen mockup](img/S27-01-admin-sales-pipeline.png)

![S27 List view](img/S27-02-pipeline-list.png)

![S27 Assign popup](img/S27-03-assign-lead.png)

![S27 lead case page (S54), Internal / Admin Reviews tab](img/S27-04-lead-admin-review.png)

![S27 design request assessment on the case page (S54)](img/S27-05-design-assessment.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

### 3.1 Stages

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

### 3.2 Top bar, Board and List

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header | Heading + text | "Sales Pipeline"; Sales Admin: "Every new lead lands in Lead In. Press Assign to hand it to a Sales."; Sales: "Your assigned leads and orders." | Yes | — |
| 2 | Customer-type tabs | Tabs with counts | All customers, B2B – Business Buyer, B2C – Individual Buyer, Unclassified (`model` = "", BusinessBuyer, Individual, Unclassified) | Yes | Allowlisted. |
| 3 | View switch | Toggle | Board / List (`view=board\|list`) | Yes | Board loads up to 100 cards; List pages 20 rows. |
| 4 | Search | Search input | "Search name or reference", max 100 characters (`q`) | No | Trimmed. |
| 5 | Time range | Toggle | Today / All time (`period`); a custom From–To range in the filter menu | No | Valid dates. |
| 6 | Filter menu | Popover | Status (order statuses grouped by stage; "All statuses"), Owner ("All owners", Unassigned, each Sales; Sales Admin only), toggles "Awaiting assessment" and "Due date missing"; "Clear filters" | No | Allowlisted keys: q, order_status, product, from, to, stage, period, owner, awaiting, due_missing. |
| 7 | Board column | Column | Stage name, count, up to 4 cards then "+N more" / "Show less"; "No cases in this stage" | Yes | — |
| 8 | Case card | Card | Reference, customer, product, owner, status, one design readiness badge (Overdue, Design ready, Dony design, Customer design), "Due date missing" / "Overdue" | Yes | — |
| 9 | Card actions | Buttons | "Open case"; Sales Admin on Lead In: "Assign"; open leads: "Move", "Mark as lost" | Conditional | See section 6. |
| 10 | Board legend | Footer | "Red edge in Lead In: not assigned to a Sales yet"; "Auto: Closed Won is set by the system when the deposit is confirmed" | Yes | — |
| 11 | List table | Table | Columns Reference, Customer, Product, Stage, Status, Assignee, Requested deadline, Last activity, actions; paging footer; "No cases match these filters." | Yes (List) | — |

### 3.3 Add lead (Sales Admin)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | "+ Add lead" | Button | Opens the Add lead dialog | — | Sales Admin only. |
| 2 | Customer | Select | Registered customers without an open lead; "Every customer already has an open lead." when none | Yes | One open lead per customer (MFG-08 BR-001). |
| 3 | Customer type | Radio | Business Buyer (B2B) / Individual Buyer (B2C) | Yes | — |
| 4 | Add lead | Submit | Creates a Lead In card | — | Idempotent. |

### 3.4 Assign and reassign (Sales Admin)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Assign / bulk assign | Button | On a Lead In card; in List view, select classified Lead In rows ("N leads selected", "Assign to Sales", "Clear") | — | Unclassified leads must be classified first ("Classify customer model" on S54). |
| 2 | Sales picker | Search + list | "Search Sales by name or email"; active Sales accounts | Yes | "Select a Sales to continue." |
| 3 | Assign & move | Submit | Sets the owner and moves Lead In → Assigned; "Reassign lead" keeps the stage | — | Expected version and Idempotency-Key (MFG-08 FR-003). The new owner gets an in-app notification (FR-004). |

### 3.5 Moving and closing

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Drag a card / "Move" | Drag-and-drop or button | Moves an open lead card to another column | No | Allowed only forward along Lead In → Assigned → Contacted → Design & Spec Alignment → Proposal / Quotation, or to Closed Lost. |
| 2 | "This card cannot go there" | Dialog | Reasons: "This card follows its order. It moves on its own as the order moves (design approval, sample, contract, deposit), so it cannot be dragged by hand."; "Closed Won is set by the system when the deposit is confirmed."; "Sample & Contract follows the order; it cannot be set by hand."; "A card cannot move back into Lead In."; "Cards only move forward."; "Assign this lead to a Sales first (use its Assign button)…" | — | Server re-checks every gate. |
| 3 | Mark as lost dialog | Dialog | Reason: No response, Price not accepted, Chose another supplier, Deadline not feasible, Below MOQ, Requirements changed, Duplicate, Other — internal decision; note (required for Other, up to 500 characters) | Reason required | MFG-08 BR-010. |

Sales Admin can reopen a Closed Lost lead from S54 ("Reopen to" Contacted, Design & Spec Alignment or Proposal / Quotation).

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | Skeleton board | First read |
| Empty column | "No cases in this stage" | No cards |
| No match | "No cases match these filters." | Filters remove every card |
| Auto-refresh | Board updates every 15 s while visible; pauses after 5 minutes without input | Changes by other staff |
| Session expired | Redirect to `/staff/login?return_to=…` | 401 |
| Move refused | "This card cannot go there" dialog with the reason | Disallowed drop |
| Conflict | Error message; board reloads | Stale version |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Card / row / "Open case" | Click | Open the case page, keeping the board filters for "Back to Sales Pipeline" | S54 |
| 2 | Assign | Pick a Sales, "Assign & move" | Owner set; card moves to Assigned (still shown in Lead In, without the red edge) | S27 |
| 3 | Drag or Move | Drop on a column | Assign dialog, Lost dialog, move with gates, or the refusal dialog | S27 |
| 4 | Tabs, filters, view | Change | URL query updates; page resets to 1 | S27 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Order cards cannot be dragged; their stage follows the order status. Closed Won is system-only. | MFG-08 BR-009 |
| SR-004 | Moves go forward only, one gate at a time: Assigned → Contacted needs an interaction logged after the assignment; Design & Spec Alignment → Proposal / Quotation needs the lead profile (product interest, quantity, requested deadline, design route) and design readiness "Ready for quotation". | MFG-08 BR-006 |
| SR-005 | Lead In is visible and movable only by the Sales Admin. | MFG-08 BR-001 |
| SR-006 | Closed Lost requires a reason; Other requires a note. | MFG-08 BR-010 |

### Acceptance scenarios

1. A new design request from a customer with no open lead appears in Lead In with a red edge.
2. Assigning it to a Sales removes the red edge and the lead appears on that Sales' S28.
3. Dragging an order card shows "This card cannot go there" with the order reason.
4. Dragging Design & Spec Alignment → Proposal / Quotation without readiness is refused by the server with the missing items.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-08/FR-001 | Admin board and list with tabs and filters. |
| MFG-08/FR-003, FR-004 | Add lead, assign, reassign, notify. |
| MFG-08/FR-008 | Moves, gates and Closed Lost. |
| MFG-08/FR-009 | Opens the case page S54. |

## 8. Responsive and accessibility notes

Support 360px through desktop. On narrow screens the board scrolls horizontally and the List view uses a labelled horizontal-scroll table. Every card has a "Move" button, so moving does not depend on drag-and-drop. Badges and overdue states carry text, not only colour. "Design & Spec Alignment" is shown on one line. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Confirm Mark as lost; disable duplicate submit while pending; enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No first-contact SLA or timer; assignment and interaction history only. | No | Resolved |
| 2 | Reassign only; no unassign, backward move, archive or deletion. Closed leads stay readable; Sales Admin may reopen. | No | Resolved |
| 3 | `/admin/design-requests` is not in the staff menu but is linked from S54 ("Review design request"); see C-05 in `docs/build/spec-sync.md`. | No | Open |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Stages, board, list, filters and Add lead, assignment and move rules are documented.
- [x] Loading, empty, refused-move, expired-session and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
