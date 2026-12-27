# Screen Spec: S54 Sales Pipeline Case Page

| Field | Value |
|---|---|
| Screen ID | `S54` |
| Screen name | Sales Pipeline Case Page |
| Actor | Sales Admin; Sales (own assigned leads only) |
| Priority | Could (MVP) |
| Belongs to module | [MFG-08](../specs/spec-MFG-08.md) (FR-009); MFG-05 design and MFG-06/MFG-07 order and payment actions are embedded |
| Route | `/admin/pipeline/case/{id}` (Sales Admin) and `/consultant/pipeline/case/{id}` (Sales); `{id}` is a lead, design request or order id (`?by=order` for an order; `?tab=quote` opens the Quotation tab). Board filters are kept in the query for the "Sales Pipeline" breadcrumb. The former page `/admin/design-requests?request_id={id}` redirects to that request's case, and without an id to the Sales Pipeline (S57, merged here). A quote request without a lead: `/admin/pipeline/quote/{id}` and `/consultant/pipeline/quote/{id}`. |
| Mockup image | img/S54-01-sales-case-page.png |
| Status | New in spec-sync step 2 (2026-12-22), written from the current website. Rewritten for the redesigned case page in spec sync 2 (code `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long)): stage bar, facts edited in place, five tabs, Activity panel, quote history; Admin Reviews and the quotation checklist removed. S37 is merged into this page (C-04). S57 is merged into this page (C-05). spec sync 3 (code at `4a17a2ec`, 2026-12-22): stage bar follows the order, unsaved notice for inline edits, sleeve images.; owner answers 2026-12-22 (C-03, C-05, C-38) Owner answers 2026-12-22 applied (C-42). |


## 1. Purpose

**Shown when:** A staff user opens a card or row on [S27](S27-admin-sales-pipeline.md) or [S28](S28-sales-pipeline.md), or follows a notification. The page shows one customer case: the stage bar, the request and customer facts, design work, quotes, its order (if any) with contract, payment, production and delivery, and the staff activity. It replaces the old detail panel and the separate order detail page S37 (`/admin/orders/{id}` redirects to the pipeline, which opens this page; owner decision 2026-12-22, C-04).

**The user leaves this screen when:** They choose the "Sales Pipeline" breadcrumb, open the contract PDF, follow "Production planning", or follow a staff-menu link. The Design Workspace ([S29](S29-staff-design-workspace.md)) is embedded in the Design service tab.

## 2. Mockup

![S54 case page for a lead](img/S54-01-sales-case-page.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence. The image shows the case page before the redesign in code `c153acbc` (CRM Profile / Design / Order / Internal tabs) and is out of date.

## 3. Element inventory

### 3.1 Header and stage bar

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Breadcrumb | Link | "Sales Pipeline / {customer}"; returns to S27/S28 with the same filters | Yes | — |
| 2 | Case heading | Heading | "{customer, or company for a Business Buyer} - {product}"; reference; sub-column badge; order status and batch badge (Merging / Merged) on an order case; "Copy link" ("Copied") | Yes | — |
| 3 | Stage bar | Steps | Not contacted, Contacted, Design, Quotation, Contract & deposit, Production and delivery, Completed, each done / now / to do. Once the case has an order, the bar follows the order, like the board. Clicking a step opens "Next step": the next step with "Dony's turn" / "Customer's turn", "Move to {step}" when the move is allowed, or why not: "Choose the Sales in charge first.", "Log the call or message on the right first, then click this step.", "The customer has to be contacted first.", "Fill in the product, quantity and wanted date first.", "The design has to be agreed first.", "No design is in scope yet.", "A design in scope is not approved yet.", "A technical adjustment is still required.", "Cards only move forward.", "This step follows the order; it moves by itself." | Yes | Same gates as S27. Moving to Design asks "Who makes the design?" (The customer / Dony). Moving to Quotation marks the design ready first (MFG-08 BR-007). "Mark as not required" clears a technical adjustment. On an order case the next order step (section 3.6–3.8) is offered in this dialog. |
| 4 | End of the bar | Button / label | "Not successful" (open lead without an order; opens "Mark {name} as lost"); "Cancel order" (Sales Admin, order before production; section 3.9); "Lost" with the reason and note | Conditional | MFG-08 BR-010. |
| 5 | Reopen | Steps | Sales Admin on a Closed Lost lead: the Contacted, Design and Quotation steps offer "Move to …" | Conditional | MFG-08 US-2 #7. |
| 6 | Urgent notice | Button | "Cancellation request · {status} — answer it" opens the Next step dialog | Conditional | — |
| 7 | Case without a lead | Layout | A design request or order not linked to a lead shows the column bar with its sub-column, whose turn it is and a hint (for example "Assess the design request and propose the fee."), the facts Contact person, Sales in charge, Phone / Zalo, Email, Order, Order total, Deposit, Balance, the tabs; the Sales Admin assesses, rejects, changes the fee, sets the due date and confirms a paid cancellation on the Design service tab (sections 3.4 and 3.9) | Conditional | — |

### 3.2 Request and Customer facts

Each value is edited where it is shown: click, type, then Enter or click away to save; Escape cancels. "Show all fields" / "Show fewer fields" toggles the extra rows. Closed leads are read-only; a Sales cannot edit a Lead In lead.

| # | Group | Fields | Validation |
|---|---|---|---|
| 1 | Request | Sales in charge (Sales Admin: select to assign or reassign an open, classified lead), Product interest, Quantity (the order's values on an order case), Requested deadline; more: Source (—, Hotline, Zalo, Facebook, Referral, Walk-in, Other), Call at (from the design request) | Quantity at least 1. Profile fields are saved together (MFG-08 FR-008). |
| 2 | Customer | Contact person, Customer model (Sales Admin: "Choose model" for an Unclassified lead), Name on the order (when it differs), Phone / Zalo, Email; more: Company, Position | Phone 8–20 digits or + ( ) . - space; company up to 200, position up to 100 characters ("Check the contact fields: …"). |

### 3.3 Tabs

| # | Tab | Content |
|---|---|---|
| 1 | Design service | Section 3.4 |
| 2 | Quotation | Section 3.5 |
| 3 | Order | Section 3.6; "No order has been placed yet." |
| 4 | Contract and payment | Section 3.7 |
| 5 | Production and delivery | Section 3.8 |

The page opens on the tab of the card's column (Order on an order case; Quotation with `?tab=quote`). A tab the case has not reached says "Nothing here yet. This fills in as the case moves forward."

### 3.4 Design service tab

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Design requests | Table | "Design requests N": Request (`YC-…`), Product, Complexity, Version, Sent, Status; one row per design of a request; waiting rows first; "Show all N rows" past 8; cancelled and rejected requests hidden behind "Show cancelled requests (N)". On an order case only the request its design came from. Empty: "The customer has not asked for design service." / "This order does not use design service." | — | MFG-05 owns the data. |
| 2 | Complexity | Select (Sales Admin or the lead's Sales owner) | "Not assessed", Simple, Complex; choosing opens "Design service assessment": Complexity, Rationale (1–500), Proposed design fee (VND, Complex, suggested from configuration), Committed due date (optional, Simple, when the lead has an owner); "Complete assessment"; "Reject request" with "Reason shown to the customer". A proposed fee not yet accepted: "Change the fee", "Send the new fee". | Conditional | MFG-05 FR-006/FR-007. An Unclassified lead shows a hint to classify it (Business Buyer or Individual) before assessing its design request. The Customer accepts the fee on S26. |
| 3 | Request details | Facts | Ordering for (read-only), Requirements, Quantity, Requested deadline, Company, Phone / Zalo, Email, Call at, Assessment note, Rejection reason, Design fee ("Free", "… · Customer agreed", "… · Waiting for the customer to agree"), Design delivery date; customer cancellation banner (section 3.9 #1) | — | — |
| 4 | Design delivery date | Date-time + "Save date" | Assigned / InProgress request, Sales Admin or the lead's Sales owner | — | Later than now (owner decision 2026-12-22: the Sales owner may set it too). |
| 5 | Design scope | Buttons | "Not approved yet, so it blocks the quotation." / "Left out of the quotation." with "Leave out of the quotation" / "Include again" | — | Dropping keeps the design history (MFG-08 BR-008). |
| 6 | Design workspace | Embedded | The S29 workspace for the design, or for an Assigned / InProgress request without a design yet | — | MFG-05 BR-014. |

### 3.5 Quotation tab

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Quote request (Sales Admin) | Form | "Quote request QR-…", "{quantity} pcs · {product}"; "Total price in VND, delivery and fees included"; "Send the price" / "Send a new price"; "The price is valid for 7 days from the moment you send it." | Price | 100,000–9,999,999,999 VND; "This quote has already been ordered." (MFG-08 BR-013) |
| 2 | Price on the order | Fold | On an order case: "Version N · Price on the order · {order number} · Final — ordered" with the order's price (Subtotal, Design fee, Sample fee, Discount, Shipping, Tax (demo), Total) and "Open order …" | Conditional | "Price, design and address are snapshots and can't be edited." |
| 3 | Quote history | Folds | Each earlier price, newest first: "Version N", date, total, Still valid / Quote expired / Replaced / Ordered / Waiting for Dony to quote; Quoted by (Dony (large order) / Website (automatic)), Product interest, Quantity, Subtotal, Shipping, Quoted price, Valid until, Order | — | Empty: "The customer has not asked for a price yet. A price appears here after they request it on the website." Loading: "Loading quote history…". Error: "Could not load quote history." with Retry. |

A quote request with no lead has its own page `/admin/pipeline/quote/{id}` (Sales: `/consultant/pipeline/quote/{id}`) with the breadcrumb, the customer name and the same form; "This quote request is not available. It may already be ordered."

### 3.6 Order tab

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Order | Facts | Order number, Quotation ("Price on this order"), Created, Status, Product and SKU, Sizes, Quantity, Order total | Yes | — |
| 2 | Sample | Facts + actions (Sales Admin) | "No physical sample for this order." or Started, Sent, Courier, Tracking number, Delivered, Customer answers by, Approved; "Begin sample", "Dispatch sample" (Carrier *, Tracking number *, Estimated delivery from / to), "Record sample delivered"; after delivery: "The customer must answer by …. After that the system only warns; you decide whether to wait or cancel.", and "What must change in the new sample" with "Make a new sample" (confirm "Make a new sample? The order goes back to sample preparation. No extra fee is added."); after that time "Cancel: customer did not respond (charge service fee)" | Conditional | Only the next step for the status (MFG-07 FR-006). The Customer has 1 working day to answer; no automatic closing. |
| 3 | Files of this order | Files + uploads (Sales Admin) | Design specification, customer changes, front, back, left and right sleeve (when the design prints on a sleeve), logos (a vector logo also offers "Download SVG", MFG-05 FR-023), technical drawing, other files; "Replace logo file" (one per logo); "Upload technical drawing" / "Replace technical drawing" | Conditional | PNG, JPEG or WebP (drawing also PDF). A logo is replaced after agreeing with the Customer outside the system, not on a Cancelled or Completed order; "That logo is no longer on this order. Reload the page." |
| 4 | Order alerts | Banners | "Read-only: Sales Admin performs fulfillment updates." (Sales); "Buyer type changed — confirm with the customer"; "Cancelled {time} from {status} · Reason: …" | Conditional | — |

### 3.7 Contract and payment tab

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Payments | Ledger | Deposit (simulated), Balance (simulated) with status (Due, Overdue, Settled, Locked …); balance due text; "Payment transactions (N)": Deposit, Balance, Service fee | Yes | Simulated; no bank is contacted. |
| 2 | Refunds (Sales Admin) | Actions | "Refunds (simulated, no bank contacted)": "Record refund success", Failure reason + "Record refund failure", "Retry failed refund" | Conditional | MFG-06. |
| 3 | Contract | Section | "Contract vN", status, "Signed …" / "Not signed", "Open contract PDF", "Earlier versions"; in PendingContract (Sales Admin): Contract language (Tiếng Việt / English), Contract template, "Generate contract" / "Replace unsigned contract" (confirmation); "No contract yet. It can be generated after the physical sample is approved."; "No physical sample for this small order. Generate the contract for the Customer to sign."; "No active contract template in this language. Publish one in Contracts before generating." | Conditional | MFG-07/MFG-09. Customer signs on S38. After a batch closes the contract carries the official delivery date (MFG-10). |
| 4 | Buyer | Facts | Legal name, Buyer type ("Individual over 99 pcs — confirm buyer"), Tax ID, Citizen ID (last four digits), Signer position, Contact | Yes | — |

### 3.8 Production and delivery tab

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Production plan | Facts | Production plan ("Standard · 7 calendar days from verified deposit" or Flexible), Production started, Latest due date, Batch wait ends; "Production planning" link | Yes | — |
| 2 | Shipments and delivery | Facts | Sample shipment, Goods shipment, Delivery evidence, Auto-confirms receipt, Received; Recipient, Ship to; "Nothing has been shipped yet." | Yes | — |
| 3 | Fulfilment steps (Sales Admin) | Actions in the Next step dialog | "Start production" (or start the batch from Production Planning S46), "Mark as shipped" (Carrier *, Tracking number *, Estimated delivery from / to), "Record delivery evidence", "Confirm receipt on Customer’s behalf" | Conditional | Only the next step for the status. |

### 3.9 Cancellation

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Customer cancellation banner | Banner | On a design request or order the Customer cancelled after design or sample work: "Cancellation waiting for your confirmation" with the fee paid (simulated) and the reason; Sales Admin: "Confirm payment and cancel" (confirmation "Confirm that the fee was received? The cancellation cannot be undone."); afterwards "Cancelled by the customer" | Conditional | Owner decision 2026-12-22 (C-10): the order or request is cancelled only after the Sales Admin confirms the fee was received; with no fee it is cancelled at once (MFG-06). |
| 2 | Cancellation request | Section | Normal orders: "Cancellation request · {status}", Customer reason, fees to charge; Pending: note, "Approve cancellation", "Reject — order continues" (note required); Approved: "Approved. Waiting for the customer to pay until …; otherwise the order continues." | Conditional | MFG-06 cancellation rules. |
| 3 | Cancel order (Sales Admin) | Section | "Cancel this order?"; "Captured payments will be refunded in full (simulated) without a cancellation fee." / "No payment has been captured; no refund is needed."; Cancellation reason *; "Confirm cancellation", "Keep order" | Conditional | Before InProduction. |

### 3.10 Activity panel

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Activity | Tabs + list | All (lead activity and order history, newest first), "Interactions (N)", "Internal Notes (N)"; "No activity yet.", "No contact logged yet.", "No internal note yet." | Yes | Staff-only. |
| 2 | Log contact | Form (Interactions tab) | Channel Phone / Zalo / Email / Meeting; "Contact time" or "Meeting time" (Vietnam time); "What was discussed with the customer?" / "Who attended and what was agreed?"; "Log contact" | — | Not in the future; up to 5000 characters (MFG-08 section 5.4). |
| 3 | Add note | Form (Internal Notes tab) | "Note for staff only", "Pin to top", "Add note" | — | Up to 5000 characters; up to three pinned notes. |

There is no Admin Review on this page (removed, MFG-08 section 10, #8). There is no command to link a customer design by hand.

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading case…" / "Loading lead…" / "Loading order…" / "Loading quote history…" | Read pending |
| Not in scope | "Sales case" with the error; for a lead "This lead is not in your scope (it may have been reassigned)…" | 403/404 for a Sales |
| Action failed | Error message above the facts or in the section | Server refusal |
| Session expired | Redirect to `/staff/login?return_to=…&reason=expired` (`reason=unsaved` when a command, including an order action, was not saved or a fact edited in place has unsaved changes). The unsaved text itself is not kept. | 401 |
| Auto-refresh | Re-read every 15 s while visible; a failed background read keeps the case and any unsaved input on screen | Changes elsewhere |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Log contact | Save | Adds the interaction; allows the move to Contacted | S54 |
| 2 | Stage step | Activate, then "Move to …" | Moves with gates, asking the design route when moving to Design | S54 |
| 3 | A fact | Edit, Enter | Saves the field | S54 |
| 4 | Complexity | Choose, complete assessment | Assesses the request; the Customer sees the fee on S26 | S54 / S26 (Customer) |
| 5 | Generate contract | Confirm | Creates the contract for the Customer to sign | S54 / S38 (Customer) |
| 6 | Send the price | Submit | Prices the quote request for 7 days | S54 |
| 7 | Confirm payment and cancel | Confirm | Cancels the order or design request | S54 |
| 8 | Breadcrumb | Activate | Returns with filters | S27 / S28 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | A Sales sees only cases currently assigned to them; Sales Admin sees all. | MFG-08 FR-009, BR-003 |
| SR-004 | Internal notes and interactions are staff-only. | MFG-08 BR-003, BR-004 |
| SR-005 | Fulfilment, sample, contract, refund, cancellation, logo replacement, quote pricing, assignment and classification are Sales Admin only. Design assessment and the committed design date: Sales Admin or the lead's Sales owner. | MFG-05, MFG-06, MFG-07, MFG-08 |
| SR-006 | Payments are simulated. Customer notices are in-app, plus the order-placed and delivery-verified emails (owner decision 2026-12-22). | Project baseline |

### Acceptance scenarios

1. A Sales opens a case reassigned to someone else and sees the out-of-scope message.
2. A Sales logs a contact, then moves the lead to Contacted from the stage bar.
3. The lead's Sales owner completes the assessment with a fee; the Customer then sees the fee on S26.
4. A lead whose route is "The customer" moves to Quotation without a linked design.
5. "Generate contract" is unavailable until the physical sample is approved (or the order needs no sample).
6. After the Customer pays the cancellation fee, "Confirm payment and cancel" cancels the order.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-08/FR-002, FR-006, FR-007, FR-008, FR-009 | Lead context, activity, notes, contact facts, moves, case page. |
| MFG-08/FR-011 | Quotation tab and quote request page. |
| MFG-05/FR-006, FR-007, FR-009, FR-010, FR-013 | Assessment queue on the case, committed date, embedded design workspace, confirmation of a paid cancellation. |
| MFG-06, MFG-07 | Order steps, contract generation, payments, refunds and cancellation. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | The assessment hint for an unclassified lead names only Business Buyer and Individual (owner answers 2026-12-22, C-03). | No | Resolved |
| 2 | Admin Review is fully removed, including the `review` and `review_decide` commands; old rows stay stored, read-only and are not shown (owner answers 2026-12-22, C-38). | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
