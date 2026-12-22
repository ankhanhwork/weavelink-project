# Screen Spec: S54 Sales Pipeline Case Page

| Field | Value |
|---|---|
| Screen ID | `S54` |
| Screen name | Sales Pipeline Case Page |
| Actor | Sales Admin; Sales (own assigned leads only) |
| Priority | Could (MVP) |
| Belongs to module | [MFG-08](../specs/spec-MFG-08.md) (FR-009); MFG-05 design and MFG-06/MFG-07 order and payment actions are embedded |
| Route | `/admin/pipeline/case/{id}` (Sales Admin) and `/consultant/pipeline/case/{id}` (Sales); `{id}` is a lead, design request or order id (`?by=order` for an order). Board filters are kept in the query for "Back to Sales Pipeline". |
| Mockup image | img/S54-01-sales-case-page.png |
| Status | New in spec-sync step 2 (2026-12-22), written from the current website. |


## 1. Purpose

**Shown when:** A staff user opens a card or row on [S27](S27-admin-sales-pipeline.md) or [S28](S28-sales-pipeline.md), or follows a notification. The page shows one customer case: the lead with its customer and lead profile, design work, its order (if any) and internal notes. It replaces the old detail panel and the separate order detail page (`/admin/orders/{id}` redirects to the pipeline, which opens this page).

**The user leaves this screen when:** They choose "Back to Sales Pipeline", open the Design Workspace ([S29](S29-staff-design-workspace.md)), open the contract PDF, or follow a staff-menu link.

## 2. Mockup

![S54 case page for a lead](img/S54-01-sales-case-page.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

### 3.1 Header and stage path

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Back to Sales Pipeline | Link | Returns to S27/S28 with the same filters | Yes | — |
| 2 | Case heading | Heading | Reference; customer name; product; stage chip (Assigned shows as Lead In); case or order status; batch status when the order joined a batch | Yes | — |
| 3 | Stage path and next move | Buttons | Next stage, "Mark as lost"; Sales Admin: Assign / "Reassign lead", "Reopen to" Contacted / Design & Spec Alignment / Proposal / Quotation on a closed lead | Conditional | Same gates as S27. Hints: "To move to Contacted, log an interaction with the customer after the assignment."; "Sample & Contract and Closed Won follow the order automatically."; "Closed Won is set automatically when the deposit is confirmed."; "Lead In · waiting for assignment by the Sales Admin." |
| 4 | Classify customer model | Action | Business Buyer / Individual Buyer; Sales Admin only, for an Unclassified lead | Conditional | Must be set before assignment. |

### 3.2 Tabs

| # | Tab | Content |
|---|---|---|
| 1 | CRM Profile | Customer contact; Lead profile: Ordering for, Product interest, Estimated quantity, Requested deadline, Design route * (Customer provided / Dony support required), Requirement summary (optional, 10–200 characters); "Log interaction" (Channel: Phone, Zalo, Email, Meeting, Messenger, Other; When (Vietnam time); What was discussed) and the activity history "Customer and design history". |
| 2 | Design | Design request and assessment (section 3.3), Quotation checklist and linked designs (section 3.4). |
| 3 | Order | Shown when the lead has an order (section 3.5). |
| 4 | Internal | "Internal note (staff only)" with "Add note" and up to three Pinned notes; Request Admin Review ("Request for a Sales Admin decision", "Request to change the design due date"); Sales Admin decides Approve / Reject with a decision note. |

### 3.3 Design request (Design tab)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Request summary | Facts | The customer's S24 request; "No design request yet. The Customer creates one at S24." | — | — |
| 2 | Design service assessment | Form (Sales Admin) | Complexity Simple / Complex; Proposed design fee (VND); Rationale; "Complete assessment"; "Reject request" with a reason shown to the customer; "Change the fee" | Fee and rationale required | MFG-05 FR-006. The Customer accepts the fee on S26 and pays it as SERVICE_FEE. |
| 3 | Committed due date | Action (Sales Admin) | "Set committed due date" / "Change committed due date" | — | Sales asks through "Request due date change". |
| 4 | Final design | Action | "Add final design" opens S29; "View final design"; closed with "Closed for new designs after Design & Spec" after that stage | — | MFG-05 BR-014. |
| 5 | Review design request | Link (Sales Admin) | Opens `/admin/design-requests` ([S57](S57-design-request-triage.md)) | — | — |

### 3.4 Quotation checklist and designs (Design tab)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Quotation checklist | Checklist | Garment type, Fabric, Colours, Size mix, Size chart, Logo/artwork placement, Printing/embroidery method, Private label / brand label, Artwork/tech pack received, Specification notes; each Required / Not required | — | "Mark ready for quotation" sets readiness Ready for quotation (MFG-08 BR-007). |
| 2 | Designs in scope | List | Linked designs with Orderable / Not orderable; "Mark as dropped" / "Restore to scope"; "Link a customer design (e.g. saved in S20)"; "Start design workspace" | — | Dropping keeps the design history (BR-008). |

### 3.5 Order (Order tab)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Order progress | Stepper | Design approval, Sample preparing, Sample shipped, Sample review, Contract & deposit, Production, Shipping, Delivery & balance; "Next step" | Yes | "Only the next step is allowed. Shipping requires carrier and tracking number." |
| 2 | Order items and snapshots | Facts | Items, Design files (a vector logo also offers "Download SVG", MFG-05 FR-023), Ship to, Buyer type; "Price, design and address are snapshots and can't be edited." Warnings: "Buyer type changed — confirm with the customer", "Individual over 99 pcs — confirm buyer" | Yes | — |
| 3 | Sample actions (Sales Admin) | Buttons | "Begin sample", "Dispatch sample" (carrier, tracking number), "Record sample delivered", "Cancel: customer did not respond (charge service fee)" | Conditional | Customer has 1 working day to answer the delivered sample. |
| 4 | Contract | Section | Contract language (English / Tiếng Việt), Contract template, Signer position, Citizen ID (individual), "Generate contract", "Replace unsigned contract", "Open contract PDF"; "No contract yet. It can be generated after the physical sample is approved."; "No physical sample for this small order. Generate the contract for the Customer to sign."; "No active contract template in this language. Publish one in Contracts before generating." | Conditional | MFG-07. Customer signs on S38. |
| 5 | Production and shipping (Sales Admin) | Buttons | "Start production" (or start the locked batch from Production Planning S46), "Mark as shipped" (Carrier, Tracking number, Estimated delivery from/to), "Record delivery evidence", "Confirm receipt on Customer's behalf" | Conditional | Sales sees "Read-only: Sales Admin performs fulfillment updates." |
| 6 | Payments | Table | Payment transactions: Deposit (simulated), Balance (simulated), Design fee; status Pending / Succeeded / Failed; Discount, Tax (demo), Total | Yes | Simulated; no bank is contacted. |
| 7 | Cancellation | Section | "Cancellation request" with "Approve cancellation" / "Reject — order continues" (note required to reject); "Cancel order" for staff; refunds "Refunds (simulated, no bank contacted)" with "Record refund success", "Record refund failure", "Retry failed refund" | Conditional | MFG-06 cancellation rules. |
| 8 | Order activity | Timeline | Status changes and actions | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading case…" / "Loading order…" | Read pending |
| Not in scope | "Sales case" with "This lead is not in your scope (it may have been reassigned)…" | 403/404 for a Sales |
| Action failed | Error message above the tabs ("Action failed.", "Upload failed.") | Server refusal |
| Session expired | Redirect to `/staff/login?return_to=…` | 401 |
| Auto-refresh | Re-read every 15 s while visible | Changes elsewhere |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Log interaction | Save | Adds the interaction; allows the move to Contacted | S54 |
| 2 | Next stage | Activate | Moves with gates | S54 |
| 3 | Add final design | Activate | Opens the Design Workspace | S29 |
| 4 | Generate contract | Confirm | Creates the contract for the Customer to sign | S54 / S38 (Customer) |
| 5 | Back to Sales Pipeline | Activate | Returns with filters | S27 / S28 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | A Sales sees only cases currently assigned to them; Sales Admin sees all. | MFG-08 FR-009, BR-003 |
| SR-004 | Internal notes, interactions and Admin Reviews are staff-only. | MFG-08 BR-003, BR-004 |
| SR-005 | Fulfilment, sample, refund and assessment actions are Sales Admin only. | MFG-05, MFG-06, MFG-07 |
| SR-006 | Payments are simulated. Customer notices are in-app, plus the order-placed and delivery-verified emails (owner decision 2026-12-22). | Project baseline |

### Acceptance scenarios

1. A Sales opens a case reassigned to someone else and sees the out-of-scope message.
2. A Sales logs an interaction, then moves the lead to Contacted.
3. Sales Admin completes the assessment with a fee; the Customer then sees the fee on S26.
4. "Generate contract" is unavailable until the physical sample is approved (or the order needs no sample).

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-08/FR-002, FR-006, FR-007, FR-008, FR-009 | Lead context, activity, notes, reviews, moves, case page. |
| MFG-05/FR-006, FR-010 | Assessment; opening S29. |
| MFG-06, MFG-07 | Order progress, contract generation, payments and refunds. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | The design request text for an unclassified lead still mentions "Reseller Shop"; see C-03 in `docs/build/spec-sync.md`. | No | Open |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
