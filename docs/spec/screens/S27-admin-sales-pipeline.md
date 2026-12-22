# Screen Spec: S27 Sales Pipeline (Sales Admin)

| Field | Value |
|---|---|
| Screen ID | `S27` |
| Screen name | Sales Pipeline (Sales Admin) |
| Actor | Sales Admin |
| Priority | Could (MVP) |
| Belongs to module | [MFG-08](../specs/spec-MFG-08.md) (Sales pipeline, CRM); MFG-05 design data and MFG-06 order status are projected read-only. |
| Route | `/admin/pipeline?model=&view=board\|list&q=&order_status=&product=&from=&to=&stage=&period=&owner=&awaiting=&due_missing=&page=`. `/admin/orders` and `/admin/orders/{id}` redirect here (List view, or `?order={id}`), because S36/S37 are merged into this screen and S54. Opening a card goes to the case page S54; a quote request without a lead opens `/admin/pipeline/quote/{id}`. |
| Mockup image | img/S27-01-admin-sales-pipeline.png (Board); img/S27-02-pipeline-list.png (List); img/S27-03-assign-lead.png (Assign popup); img/S27-04-lead-admin-review.png (lead case page S54, Admin Reviews); img/S27-05-design-assessment.png (case page S54, design request assessment) |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Replaces the earlier detail-panel design: lead and order details now open on the case page S54. Updated in spec sync 2 (code `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long)): seven work columns with sub-columns, "Contract & deposit" (was "Closing"), quote cards, Add lead with activation link, sort, card fields and quick filters. |


## 1. Purpose

**Shown when:** The Sales Admin opens Sales Pipeline from the staff menu (also the staff home for this role). One board holds every lead, order and large-order quote request of Dony, for both customer types. The Sales Admin adds leads, classifies and assigns them, reassigns owners and moves or closes leads. Each Sales works the same records in [S28](S28-sales-pipeline.md).

**The user leaves this screen when:** They open a case ([S54](S54-sales-case-page.md)), follow a staff-menu link, or sign out.

## 2. Mockup

![S27 screen mockup](img/S27-01-admin-sales-pipeline.png)

![S27 List view](img/S27-02-pipeline-list.png)

![S27 Assign popup](img/S27-03-assign-lead.png)

![S27 lead case page (S54), Internal / Admin Reviews tab](img/S27-04-lead-admin-review.png)

![S27 design request assessment on the case page (S54)](img/S27-05-design-assessment.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence. These images show the board and case page before the redesign in code `c153acbc` (stored-stage columns, Move buttons, Admin Reviews tab) and are out of date.

## 3. Element inventory

### 3.1 Columns

The board shows seven work columns. They are worked out each time from the stored stage, the order status, the design request state and any large-order quote request (MFG-08 section 5.5); no column is stored. The stored stages (Lead In … Closed Lost) still drive every server gate.

| # | Column | Sub-columns | Cards shown | How a card gets there |
|---|---|---|---|---|
| 1 | Lead | Not contacted, Contacted | New leads (Lead In), Assigned and Contacted leads. A dashed red edge means no Sales is assigned yet. | A first design request, order or quote request, or Add lead (MFG-08 BR-012); Assign; logging a contact and moving to Contacted. |
| 2 | Design | To assess, Designing, Waiting for the customer | Leads whose design request is being assessed, waits for the Customer to accept the fee, or is being designed; leads in Design & Spec Alignment | The design request state, or a move from Contacted. |
| 3 | Quotation | No price requested yet, Waiting for Dony to quote, Quoted | Leads in Proposal / Quotation or with a delivered design; large-order quote cards | Move with gates; a quote request by the Customer; Sales Admin pricing. |
| 4 | Contract & deposit | Sample, Contract and deposit | Order cards from AwaitingDigitalApproval to AwaitingDeposit | Follows the order; never set by hand. Called "Closing" until 2026-12-22. |
| 5 | Production and delivery | Production, Delivering, Awaiting payment | Order cards from Confirmed to DeliveredAwaitingBalance | Follows the order; never set by hand. |
| 6 | Completed | — | Completed orders; Closed Won leads without an order | Set by the system (MFG-08 BR-009). |
| 7 | Lost | — | Cancelled orders; leads closed with a reason | "Mark as lost" / "Not successful" with a reason; cancelled orders. |

Completed and Lost start folded as narrow strips. Every column can be folded ("Collapse") and split into its sub-columns ("+ Sub-columns"); each column scrolls by itself, and dragging the empty board pans it sideways. A lead whose only item is a quote request is shown by its quote card, not twice.

### 3.2 Top bar, Board and List

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header | Heading + text | "Sales Pipeline"; Sales Admin: "Every new lead lands in Lead In. Press Assign to hand it to a Sales."; Sales: "Your assigned leads and orders." | Yes | — |
| 2 | Customer-type tabs | Tabs with counts | All customers, B2B – Business Buyer, B2C – Individual Buyer, Unclassified (`model` = "", BusinessBuyer, Individual, Unclassified). Unclassified is shown only when it has cards or is selected. | Yes | Allowlisted. |
| 3 | View switch | Toggle | Board / List (`view=board\|list`) | Yes | Board reads up to 500 cards (five pages of 100); List pages 20 rows. |
| 4 | Search | Search input | "Search name, phone, email", max 100 characters (`q`). On the board it filters the loaded cards; List view searches on the server. Typing a reference that starts with SO-, DR- or CRM- switches to List view. | No | Trimmed. |
| 5 | Filter menu | Popover | Today / All time (`period`); Status (order statuses grouped under the stored stages Proposal / Quotation, Sample & Contract, Closed Won, Closed Lost; "All statuses"); Owner ("All owners", each Sales; Sales Admin only); toggles "Awaiting assessment" and "Due date missing"; Order date From–To; "Clear filters" | No | Allowlisted keys: q, order_status, product, from, to, stage, period, owner, awaiting, due_missing. |
| 6 | Sort | Menu (Board) | Latest activity (default; orders without a Sales for 24 hours first), Waiting longest, Customer A–Z | No | — |
| 7 | Manage fields | Menu (Board) | Show or hide on cards: Contact person, Need, Phone, Email, Owner, Status badge; remembered on this computer | No | — |
| 8 | Quick filters | Toggle buttons (Board) | "Without a Sales" and "Dony's turn" with counts; "Counts cover the N newest of M cards." when not every card is loaded | No | — |
| 9 | Board column | Column | Name, count, sub-column toggle, Collapse; up to 4 cards then "+N more" / "Show less"; "No cases" | Yes | — |
| 10 | Case card | Card | Avatar; "{customer, or company for a Business Buyer} - {product}"; contact line (contact person and position, company or reference); Need (with "N requests" when there are several); phone; email; "Not activated" with "Resend link" (Sales Admin); footer: "Waiting {age}" or "No Sales yet" when no Sales is assigned, otherwise the owner; one badge: design readiness (Overdue, Revision needed, In review, Design ready, Dony design, Customer design), else the next step ("Assess the request", "Pay the deposit", "Wait for the batch to fill" …), else the order status; "Assign" | Yes | "Assign": Sales Admin, on a Lead In lead or on an order whose customer has no Sales yet. |
| 11 | Quote card | Card | Customer, `QR-…` reference, "{quantity} pcs · {product}", phone, "Send the price" / "Place the order" / "Quote expired", owner or "No Sales yet", request date | Conditional | Opens the case page on the Quotation tab, or the quote page S54 when no lead is linked. |
| 12 | Board legend | Footer | "Design readiness badge, one per card by priority:" with the six badges; "Dashed red card: no Sales yet" | Yes | — |
| 13 | List table | Table | Columns Reference, Customer (with phone · email), Product, Stage (the work column), Status (order status, design request status or "Consultation"; batch badge Merging / Merged), Assignee, Requested deadline, Last activity, row menu ("Assign to Sales" / "Reassign", "Mark as lost"); paging footer; "No cases match these filters." | Yes (List) | — |

### 3.3 Add lead (Sales Admin)

Dialog "Add lead": "For a customer who contacts you by phone or Zalo. A new email receives an activation link; the customer sets their own password. Fields marked * are required."

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | "+ Add lead" | Button | Opens the dialog | — | Sales Admin only. |
| 2 | Customer name | Text | — | Yes | 1–100 characters. |
| 3 | Email | Email | An active Customer account with this email is used; a new email creates a Customer account that is not activated | Yes | Valid email, up to 254 characters. "This email belongs to an account that cannot be a customer. Use another email."; "This customer already has an open lead." (MFG-08 BR-001, BR-014) |
| 4 | Customer type | Select | Business Buyer (B2B) / Individual Buyer (B2C) | Yes | Must match a type the customer already ordered as. |
| 5 | Source | Select | Hotline (preselected), Zalo, Facebook, Referral, Walk-in, Other, or "—" | No | Optional (owner decision 2026-12-22). |
| 6 | Company, Position, Phone | Text | — | No | Company up to 200, position up to 100 characters; phone 8–20 digits or + ( ) . - space. |
| 7 | Product of interest, Quantity, Wanted by | Text, number, date | — | No | Product up to 200 characters; quantity 1–1,000,000; date today or later. |
| 8 | Need | Text area | "What does the customer need? (10–200 characters)" | Yes | 10–200 characters. |
| 9 | Assign to Sales | Select | "Assign later" or an active Sales | No | Assigns at once. |
| 10 | Add lead | Submit | Creates the Lead In card ("Saving…"); a new email gets the activation link. If the email cannot be sent the lead is not saved; too many emails: "Too many emails were sent. Try again later." | — | Idempotent. |

### 3.4 Resend activation link (Sales Admin)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | "Resend link" | Button on a "Not activated" card | Opens "Resend activation link": "{name} has not activated the account. Correct the email if it was typed wrong." | — | Sales Admin only. |
| 2 | Email | Email | The current email, editable | Yes | "Another account already uses this email."; "This customer has already activated the account." |
| 3 | Send link | Submit | Sends the link again ("Sending…") | — | — |

### 3.5 Assign and reassign (Sales Admin)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Assign / bulk assign | Button | On a Lead In card or an order card whose customer has no Sales; in List view, select classified Lead In rows ("N leads selected", "Assign to Sales", "Clear") | — | Unclassified leads must be classified first ("Customer model" on S54); a bulk row that is not classified shows "Skipped: classify first". |
| 2 | Sales picker | Search + list | "Search Sales by name or email"; active Sales accounts with email and "N open leads" | Yes | "Select a Sales to continue." |
| 3 | Assign & move | Submit | Sets the owner and moves Lead In → Assigned; "Reassign lead" keeps the stage | — | Expected version and Idempotency-Key (MFG-08 FR-003). The new owner gets an in-app notification (FR-004). |

### 3.6 Moving and closing

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Drag a card | Drag-and-drop | Drop on Lead, Design or Quotation opens the Move dialog (Assign for a Lead In card); drop on Lost opens Mark as lost. The same moves are made on the case page stage bar (S54). | No | Allowed only forward along Lead In → Assigned → Contacted → Design & Spec Alignment → Proposal / Quotation, or to Lost. |
| 2 | Move dialog | Dialog | "Move {name} to {stage}". Customer contact (Channel: Phone, Email, Zalo, Messenger, Meeting, Other; When (Vietnam time); What was discussed), required when the move passes Contacted and no contact is logged ("A contact is already logged. Add another only if you want to."). "Still needed *": Product interest, Quantity, Requested deadline, Design route ("The customer has a design" / "Dony designs it"; Dony is not offered for a Reseller Shop lead). "Move" passes each stage in turn and marks the design ready before Quotation. | Per gate | Server gates (SR-004). After a refusal: "Open case"; for the contact gate: "Only a contact logged by the assigned Sales (…) counts for this move. Ask them to log it, or reassign the lead." |
| 3 | "This card cannot go there" | Dialog | Reasons: "This card moves by itself when the order or design request changes."; "This card follows its order. It moves on its own as the order moves (design approval, sample, contract, deposit), so it cannot be dragged by hand."; "Sub-columns are filled by what has happened on the case, so a card cannot be dragged between them."; "Closed Won is set by the system when the deposit is confirmed."; "Contract & deposit and Production follow the order; they cannot be set by hand."; "A card cannot move back into Lead In."; "Cards only move forward."; "Assign this lead to a Sales first (use its Assign button)…". Shows "Now at", "Next step", "Steps in between" and "Open case". | — | Server re-checks every gate. |
| 4 | Mark as lost dialog | Dialog | "Mark {name} as lost". Reason: Price not accepted, Below MOQ, Deadline not feasible, Chose another supplier, No response, Requirements changed, Duplicate, Other; Note (required for Other, up to 500 characters); "Mark as lost" | Reason required | MFG-08 BR-010. |

Sales Admin can reopen a Closed Lost lead from the stage bar on S54 (Contacted, Design & Spec Alignment or Proposal / Quotation).

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading pipeline…" | First read |
| Empty column | "No cases" | No cards |
| No match | "No cases match these filters." | Filters remove every card |
| Auto-refresh | Board updates every 15 s while visible and at once on return to the tab; pauses after 5 minutes without input | Changes by other staff |
| Session expired | Redirect to `/staff/login?return_to=…&reason=expired` (`reason=unsaved` when a command was not saved) | 401 |
| Move refused | "This card cannot go there" dialog with the reason | Disallowed drop |
| Conflict | Error message; board reloads | Stale version |
| Quotes unavailable | Quote sub-columns stay empty; the rest of the board works | Quote request read fails |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Card / row | Click | Open the case page, keeping the board filters for the "Sales Pipeline" breadcrumb; a quote card opens the Quotation tab or the quote page | S54 |
| 2 | Assign | Pick a Sales, "Assign & move" | Owner set; card stays in Lead without the red edge | S27 |
| 3 | Drag | Drop on a column | Assign dialog, Move dialog, Lost dialog, or the refusal dialog | S27 |
| 4 | Tabs, filters, view | Change | URL query updates; page resets to 1 | S27 |
| 5 | Add lead | Submit | New card in Lead; a new email gets the activation link | S27 |
| 6 | Resend link | Submit | Link sent again | S27 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Order cards, quote cards and cards whose design request is being assessed or designed cannot be dragged; their column follows the order, request or quote. Closed Won is system-only. | MFG-08 BR-009, section 5.5 |
| SR-004 | Moves go forward only, one gate at a time: Assigned → Contacted needs an interaction logged after the assignment; Design & Spec Alignment → Proposal / Quotation needs the lead profile (product interest, quantity, requested deadline, design route) and design readiness "Ready for quotation" (no checklist; a customer-made design needs no linked design). | MFG-08 BR-006, BR-007 |
| SR-005 | Lead In is visible and movable only by the Sales Admin. | MFG-08 BR-001 |
| SR-006 | Closed Lost requires a reason; Other requires a note. | MFG-08 BR-010 |
| SR-007 | Add lead and Resend link are Sales Admin only; a lead is kept only when its activation email was sent. | MFG-08 BR-014 |
| SR-008 | Only the Sales Admin prices a quote request. | MFG-08 BR-013 |

### Acceptance scenarios

1. A new design request from a customer with no open lead appears with a dashed red edge until a Sales is assigned.
2. Assigning it to a Sales removes the red edge and the case appears on that Sales' S28.
3. Dragging an order card shows "This card cannot go there" with the reason.
4. Dragging a Design & Spec Alignment lead to Quotation without readiness is refused by the server with the missing items.
5. Add lead with a new email creates a "Not activated" card; "Resend link" sends the link again.
6. A quote request appears in Quotation › Waiting for Dony to quote and moves to Quoted when the Sales Admin sends the price.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-08/FR-001 | Admin board and list with tabs, quick filters, sort and filters. |
| MFG-08/FR-003, FR-004 | Add lead, resend link, assign, reassign, notify. |
| MFG-08/FR-008 | Moves, gates and Closed Lost. |
| MFG-08/FR-009 | Opens the case page S54. |
| MFG-08/FR-011 | Quote cards. |

## 8. Responsive and accessibility notes

Support 360px through desktop. On narrow screens the board scrolls horizontally; the board and the List table are labelled, keyboard-focusable scroll regions. Moving does not depend on drag-and-drop: the case page stage bar (S54) offers every move, and the List row menu offers Assign and Mark as lost. Badges and overdue states carry text, not only colour. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Confirm Mark as lost; disable duplicate submit while pending; enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No first-contact SLA or timer; assignment and interaction history only. | No | Resolved |
| 2 | Reassign only; no unassign, backward move, archive or deletion. Closed leads stay readable; Sales Admin may reopen. | No | Resolved |
| 3 | `/admin/design-requests` (S57) is not in the staff menu. It is linked from S54 ("Review design request") only for a design request without a lead, and from the "Cancellation fee paid" / "Customer cancelled" notifications of a design request (`?request_id=`); see C-05 in `docs/build/spec-sync.md`. | No | Open |
| 4 | The Status filter still groups order statuses under the stored stage names (Proposal / Quotation, Sample & Contract, Closed Won), while the columns use the new names; the order-card refusal still mentions "design approval", although orders no longer wait for a digital design approval. Align the wording? | No | Open |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Stages, board, list, filters and Add lead, assignment and move rules are documented.
- [x] Loading, empty, refused-move, expired-session and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
