# Spec Document: Order Management

| Field | Value |
| --- | --- |
| Module ID | `MFG-07` |
| Module name | Order Management |
| Spec version | v2.3 (spec sync 2 with the code at `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long): five-step order cards, pay-then-confirm cancellation, logo replacement, S36/S37 merged); owner answers 2026-12-22 (C-03, C-30, C-31, C-32, C-42) |
| Author (team member) | Group B |
| Date | 2026-09-26 |
| Status | Final Group B demo specification; client operating approval not claimed |
| Approved by (Client role) | Client approved, 2026-09-30 |
| DBIZ2 source | Function List MFG-07, `F-ORD-001`–`F-ORD-007`; use cases UC-C08 Track Order, UC-C07 Cancel Order, UC-S04 Update Status; screens S34, S35, S36, S37, S43, S13 |

---

## 1. Purpose and scope (mandatory)

Customers can view their made-to-order orders and follow every commitment from ordering (which records the digital-design approval, MFG-06) through sample, contract, deposit, production, receipt and final settlement. Sales Admin performs every Dony operational transition; assigned Sales has read-only access to the orders of assigned customers. An owning Customer (directly or through a cancellation request) or Sales Admin can cancel only when the lifecycle permits. This module consumes design/sample, contract, payment, refund and batch events; it does not price orders, settle payments, or generate contracts.

Priority: **Must** (see [MVP scope](../../prd.md)). The website includes order tracking (S34/S35), cancellation up to `Confirmed` with cancellation requests and simulated refunds (MFG-06 BR-013), Customer sample and delivery receipt, the 3-day receipt auto-confirmation and overdue notice (MFG-06 BR-007/BR-014), and Sales Admin transitions through InProduction and Shipped. The MVP simplifications of MFG-06 BR-019 are retired.

**Where staff work on orders.** There is no separate staff order menu. S36 and S37 have no page of their own and are recorded as merged into the Sales Pipeline screens S27/S28 (owner answer C-04): `/admin/orders` opens the Sales Pipeline List view with the order filters, and `/admin/orders/{id}` opens the order's case page (Order tab) in the Sales Pipeline. Sales uses `/consultant/pipeline` with the same views limited to assigned customers. Order creation/payment belongs to MFG-06; contract generation/signature to MFG-09; production batches to MFG-10. Always include the module prefix when referring to a function ID.

## 2. Actors (mandatory)

| Actor | Role in this module | Where it comes from |
| --- | --- | --- |
| Customer | Views own orders/details, cancels or requests cancellation of an eligible order, withdraws a request, pays the fee of a pay-then-confirm cancellation | MFG-07 resolved contract; UC-C07/UC-C08 |
| Sales Admin | Views all Dony orders, runs sample and fulfilment steps, decides cancellation requests, confirms a paid customer cancellation, cancels with reason, records refund outcomes, attaches a technical drawing, replaces a logo file | MFG-07 resolved contract; UC-S04 |
| Sales | Reads the orders of assigned customers in the Sales Pipeline; no order actions. Cannot cancel. | MFG-07 resolved contract |
| System / MFG-06 / MFG-09 / MFG-10 | Supplies simulated payment/refund, contract and batch events and runs the 5-minute order timer; not an interactive actor | Inter-module contracts |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1: Track order status (Must)

As a Customer, I can list and inspect my own orders, status timeline, immutable price/address snapshot, payment/refund summary and shipment details. Dony staff views are restricted by internal role and active customer assignment.

1. **Given** the customer has no orders, **when** My orders is loaded, **then** "No orders yet" is shown with a link to start an order; with filters and no match, "No orders match your filters" and "Clear filters".
2. **Given** orders exist, **when** My orders is loaded, **then** each order is a card with order number, product, quantity, total, a five-step progress bar (Sample, Contract, Deposit, Production, Delivery) and the next step: "Your turn" with the Customer's action (for example "Review the contract", "Pay the deposit", "Confirm you received it"; "Approve the digital design" only for older orders and sample revisions) or what Dony is doing ("Dony is making your sample"). "Review the contract" appears only once Dony has generated it, otherwise "Dony is preparing your contract"; "Confirm you received it" only after Dony verified delivery, otherwise "Your order is on the way". The page links to "My quote requests". 20 cards per page, newest first.
3. **Given** a search text (order number or product name, up to 100 characters) or a status, **when** applied, **then** only matching own orders are listed; an unsupported filter returns 422 `INVALID_FILTER`.
4. **Given** an order ID is not accessible to the actor, **when** its detail is requested, **then** the response is 404 and discloses no object data.
5. **Given** catalog prices or address data later change, **when** an old order is viewed, **then** the stored snapshot is shown without recalculation.

### US-2: Cancel order (Must)

An owning Customer or Sales Admin can cancel in an allowed state; amounts and fees follow MFG-06 BR-013. Sales employees cannot cancel. Criteria 1–5 apply to normal orders; an order from a design-service request or with a physical sample record uses pay-then-confirm (criterion 9, owner answer C-10).

1. **Given** no captured payment, no design or sample fee, and the order in `AwaitingDigitalApproval`, `DigitalDesignApproved`, or `PendingContract` with the sample skipped, **when** the Customer gives a reason (1–500 characters) and confirms, **then** the order becomes `Cancelled` at once; the page says nothing is charged. Sample revision itself is not cancellation.
2. **Given** any other state from `AwaitingDigitalApproval` to `Confirmed`, **when** the Customer sends a cancellation request with a reason, **then** a Pending request is shown on the order ("Waiting for Dony to approve") and the order does not move. A second request returns 409 `CANCEL_REQUEST_OPEN`.
3. **Given** a Pending request, **when** Sales Admin chooses "Approve cancellation" or "Reject — order continues" (a note is required to reject), **then** MFG-06 BR-013 applies: rejection keeps the order; approval with a captured deposit cancels the order and requests a refund of the deposit minus the fees (at least 1 VND); approval without payment and with fees asks the Customer to pay the service fee by the end of the next working day, otherwise the request expires and the order continues.
4. **Given** an open request, **when** the Customer chooses "Keep my order (withdraw request)", **then** the request becomes Withdrawn and any unpaid service-fee attempt is closed.
5. **Given** an order before `InProduction`, **when** Sales Admin chooses "Cancel order" with a reason, **then** it becomes `Cancelled` at no charge; "Cancel: customer did not respond (charge service fee)" also creates the SERVICE_FEE payment for the Customer.
6. **Given** a cancelled order, **then** contracts are voided, the order leaves any batch or production run (the plan needs revalidation), and a refund is requested for each captured payment; the order and its evidence are retained.
7. **Given** an order is `InProduction`, `Shipped`, `DeliveredAwaitingBalance` or `Completed`, **when** cancellation is attempted, **then** reject with 409 `CANCEL_NOT_ALLOWED`; the page shows "Cancel order · not available".
8. **Given** cancellation races with production or batch assignment, **when** both mutations contend, **then** one commits and the other returns 409.
9. **Given** a pay-then-confirm order from `AwaitingDigitalApproval` to `Confirmed`, **when** the Customer sends "Cancel request" with a reason and pays the shown fee (design fee, sample fee when a sample record exists, and the cost of a free sample already sent; simulated, recorded as a SERVICE_FEE payment), **then** the cancellation is Paid, the order is held (no status change commits) and Sales Admins are notified; the case page shows "Cancellation waiting for your confirmation" with the fee and reason, and **when** a Sales Admin chooses "Confirm payment and cancel" (confirm "Confirm that the fee was received? The cancellation cannot be undone."), **then** the order is cancelled as in criterion 6 with captured payments refunded in full. With no fee the order is cancelled at once and the case page shows "Cancelled by the customer". The Sales member assigned to the linked design request sees the banner without the button.

### US-3: Update order status (Must)

Only Sales Admin advances fulfilment, from the order's case page in the Sales Pipeline (Order tab). The page shows a "Next step" card for the current state.

1. **Given** a verified deposit and a `Confirmed` order, **when** Sales Admin chooses "Start production" and then "Mark as shipped", **then** only `Confirmed→InProduction→Shipped` is accepted as a staff fulfillment transition. A batch order starts through MFG-10; an order in a batch, or added to a batch's run, cannot start production until that batch is Confirmed (409 `BATCH_NOT_CONFIRMED`). Sales receives 403.
2. **Given** the target is Shipped, **when** carrier and tracking number are valid, **then** the server records shipped_at and makes the tracking information available.
3. **Given** Sales Admin has chosen "Record delivery evidence", **when** the Customer confirms receipt, Sales Admin chooses "Confirm receipt on Customer's behalf", or the three-calendar-day auto-confirmation expires, **then** the order advances `Shipped→DeliveredAwaitingBalance`; recording evidence alone starts the timer (shown as "Auto-confirms receipt") and does not enable final payment. There is no dispute action.
4. **Given** MFG-06 verifies the full remaining balance, **when** settlement commits, **then** the order advances `DeliveredAwaitingBalance→Completed` and staff cannot perform this transition manually.
5. **Given** a status event commits, **when** notification delivery fails, **then** the committed status remains visible on the order; a failed delivery email is logged and changes nothing.
7. **Given** an order's design files, **when** Sales Admin attaches a technical drawing (an own upload, PDF or image), **then** it is added to the order's design files without changing the order status.
6. Duplicate commands are idempotent; stale versions and skipped transitions return 409.
8. **Given** an order that is not Cancelled or Completed, **when** Sales Admin chooses "Replace logo file" (one per logo) and uploads a PNG, JPEG or WebP file, **then** that logo is swapped in the order's design files without changing the order status (owner decision 2026-12-22: a poor logo is replaced after agreeing with the Customer outside the system). An invalid file returns 422 `INVALID_LOGO`; a logo no longer on the order returns 409 `LOGO_NOT_ON_ORDER`.

### Edge cases

- Invalid pagination/filter input and invalid cancellation fields return 422.
- Unauthorized object identifiers return 404; authenticated but prohibited actions return 403.
- Notification failure never rolls back committed order state.

## 4. Flows (mandatory)

### 4.1 Usage flow

```mermaid
flowchart LR
  Customer[Customer] --> History[S34 Order List]
  Staff[Authorized staff] --> Dashboard[S36 Sales Pipeline List view]
  History --> Detail[S35 Order Detail]
  Dashboard --> StaffDetail[S37 Case page, Order tab]
  StaffDetail --> Scope
  Detail --> Scope{Owner or authorized Dony staff?}
  Scope -->|No| Denied[404 or 403]
  Scope -->|Yes| Snapshot[Show immutable order snapshot and timeline]
  Snapshot --> Cancel{Cancel eligible?}
  Cancel -->|Nothing chargeable or Sales Admin| Cancelled[Commit Cancelled]
  Cancel -->|Design-service order or sample made| PayFee[Customer pays fee, order held]
  PayFee -->|Sales Admin confirms payment| Cancelled
  Cancel -->|Otherwise| Request[Cancellation request]
  Request -->|Approved, fee paid or retained| Cancelled
  Cancelled --> Refund{Captured deposit?}
  Refund -->|Yes| RequestRefund[Request policy-based refund from MFG-06]
  Refund -->|No| Notify[Write notification event]
  RequestRefund --> Notify
  Snapshot --> Advance{Authorized lifecycle event?}
  Advance -->|Staff| Next[Confirmed to InProduction to Shipped]
  Advance -->|Customer receipt or 3-day auto-confirmation| Received[DeliveredAwaitingBalance]
  Advance -->|Verified balance| Complete[Completed]
  Next --> Notify
  Received --> Notify
  Complete --> Notify
```

### 4.2 Sequence for the main flow


```mermaid
sequenceDiagram
    actor OrderActor as Customer or authorized staff
    participant OrderUI as S34, S35, S36, S37
    participant OrderModule as Order module
    participant Database as Database
    participant PaymentModule as MFG-06 Payment
    participant Notify as In-app notifications
    OrderActor->>OrderUI: Request own or authorized order view
    OrderUI->>OrderModule: Order ID and session
    OrderModule->>Database: Enforce customer ownership or staff role/assignment scope, load snapshot and timeline
    Database-->>OrderModule: Authorized order history
    OrderModule-->>OrderUI: Snapshot, status and payment/refund summary
    alt Eligible cancellation
        OrderActor->>OrderModule: Reason, expected version and idempotency key
        OrderModule->>Database: Lock order, validate transition and persist cancellation
        opt Captured refundable amount
            OrderModule->>PaymentModule: Request policy-based refund after commit
        end
        OrderModule->>Database: Write timeline event and notification
        Notify-->>OrderActor: Notify cancellation and refund status
    else Fulfillment, receipt or settlement event
        OrderActor->>OrderModule: Authorized event and expected version
        OrderModule->>Database: Validate event owner, transition and evidence, commit
        Notify-->>OrderActor: Notify status and safe tracking link
    end
```


## 5. Functional requirements (mandatory)

FR identifiers are local to MFG-07. Access is server-checked: customers require ownership and staff require internal role or assignment authorization. Unauthenticated, prohibited and inaccessible requests return 401, 403 and 404 respectively. Mutations use UUIDs, UTC timestamps, expected-version checks and idempotency. Notifications are in-app (S13), written in the same transaction as the event, and never roll back committed state.

| FR ID | DBIZ2 Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-ORD-001 | List own orders as cards with progress and next step, with pagination, status filter and order-number/product search; default newest first; empty results are valid. | Customer | Must |
| FR-002 | F-ORD-002 | Return an authorized order snapshot, timeline, contract/payment/refund summaries and tracking details without recalculating historical prices. | Customer / authorized Dony staff | Must |
| FR-003 | F-ORD-003 | Cancel eligible pre-production orders with a trimmed 1–500 character reason, expected_version and Idempotency-Key, either directly, through a cancellation request that Sales Admin approves or rejects, or by pay-then-confirm, where Sales Admin confirms the Customer's paid fee (MFG-06 BR-013); retain evidence and request refunds through MFG-06 for captured funds. | Owning Customer / Sales Admin | Must |
| FR-004 | F-ORD-004 | Notify the Customer and Dony Sales Admins in-app after a cancellation, cancellation request or decision commits; deduplicate recipients/events and include refund status when relevant. | System | Must |
| FR-005 | F-ORD-005 | Provide staff order views inside the Sales Pipeline: the List view with order filters (S36) and the case page Order tab (S37). Sales Admin has Dony-wide rows/counts; Sales has only current assigned-customer orders, read-only, with server-enforced assignment scope. `/admin/orders` and `/admin/orders/{id}` redirect there. | Sales Admin / assigned Sales (read-only) | Must |
| FR-006 | F-ORD-006 | Enforce lifecycle transitions: only Sales Admin may begin/dispatch a sample, record sample delivery, advance `Confirmed→InProduction→Shipped`, record delivery evidence, attach a technical drawing and replace a logo file. `Shipped→DeliveredAwaitingBalance` requires Customer confirmation, Sales Admin confirmation on the Customer's behalf, or the MFG-06 order timer after verified delivery evidence plus 3 calendar days; only MFG-06 balance settlement or its zero-balance path advances to `Completed`. | Sales Admin / Customer / System | Must |
| FR-007 | F-ORD-007 | Notify the order owner in-app after a committed status change with timestamp and safe tracking link; suppress duplicates. When Sales Admin records verified delivery evidence, also send one email to the order's `contact_email` with the delivery details, the balance and a link to confirm receipt (owner decision 2026-12-22); no other status sends an email. | System | Must |

### 5.1 Input / Output contract

| FR ID | Input field | Type | Required | Output field | Type | Notes / validation |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | page, page_size, status, q | Integer / allowlisted values / text | Optional | order summaries including order_number, product, quantities, status, total, next step, reorder availability, page, page_size, total | Paginated object | page 1–1000; page_size 1–100 (default 20); status is one of the 12 order states; q (≤100 characters) matches part of `order_number` or product name, case-insensitive, within the owner's orders; other keys return 422 `INVALID_FILTER` |
| FR-002 | order_id, session | UUID / session | Yes | authorized order snapshot and timeline | Object | Own customer or authorized Dony staff; inaccessible ID 404 |
| FR-003 | order_id, action (cancel, withdraw-cancellation; staff: cancel-order with charge_service_fee, decide-cancellation with request_id, decision and note, request-refunds, settle-refund), reason, expected_version, Idempotency-Key; pay-then-confirm: Customer order_id, reason, due_vnd; Sales Admin cancellation_id | UUID, enum, string, integer, key | By action | status, cancellation request, refund requests | Object | Valid transitions only; duplicate key replays; errors as MFG-06 FR-007; confirming a cancellation that is not Paid returns 409 `CANCELLATION_CONFLICT` |
| FR-006 (replace-logo) | order_id, action replace-logo, asset_id (new upload), old_asset_id | UUID, enum, UUIDs | Yes | order status and version | Object | Sales Admin; not for Cancelled or Completed orders; 422 `INVALID_LOGO`, 409 `LOGO_NOT_ON_ORDER` |
| FR-004 | committed cancellation event | Internal event | Yes | notification IDs | UUIDs | Same transaction; deduplicated |
| FR-005 | view=list, q, order_status, from, to, product, page; or order (case page) | Allowlisted values / integers / UUID | Optional | role-scoped order list, counts and case page | Paginated object | Sales Admin: Dony-wide; Sales: current assigned customers only; scope also applies to counts and detail reads; search never widens that scope |
| FR-006 | order_id, lifecycle_event, carrier, tracking_number, estimated_delivery_from?, estimated_delivery_to?, delivery_evidence?, expected_version, Idempotency-Key | UUID, enum, conditional strings/evidence, integer, key | By transition | updated order and timeline | Object | Carrier/tracking required only for Shipped; the estimated delivery range is optional, informational and validated under MFG-06 BR-018; staff-verified delivery evidence is required before any receipt confirmation and starts the 3-day timer (MFG-06 BR-007); payment events come only from the MFG-06 settlement path |
| FR-007 | committed status event | Internal event | Yes | notification IDs | UUIDs | Same transaction; inbox authoritative |

### 5.2 Business rules

| Rule ID | Rule | Why it exists |
| --- | --- | --- |
| BR-001 | Canonical progression is in MFG-06. A new sample made by Sales Admin starts a new sample cycle with the same design and price (MFG-06 US-2.6). Only orders before `InProduction` may be cancelled; a cancelled order leaves its MFG-10 batch or run atomically for plan revalidation. | Preserve approval, deposit, production, receipt and final-payment gates. |
| BR-002 | Batch membership and batch production start follow MFG-10 Batch v5.1. Cancellation removes the order from its batch or run and invalidates the affected plan for Sales Admin revalidation. Production never starts automatically. | Human-controlled scheduling, auditable production and retained customer commitments. |
| BR-003 | Cancellation, service fee and refund amounts follow MFG-06 BR-013; refunds are simulated and Sales Admin records each outcome (a failure needs a reason and may be retried). No inventory restock occurs because Dony manufactures to order. | Made-to-order production and payment ownership. |
| BR-004 | Every access is checked server-side; customers require ownership and staff require Sales Admin or an active assignment (Sales, read-only). Every staff order action requires Sales Admin (403 otherwise). | Prevent cross-customer access and privilege escalation. |
| BR-005 | Staff cannot manually mark an order `Completed`; completion requires accepted BALANCE settlement or the authoritative zero-balance path in MFG-06; receipt must be recorded before balance becomes payable. | Prevent false delivery and revenue completion. |

### Analytics evidence integration (MFG-11)

MFG-11 consumes the append-only order timeline and committed cancellation/fulfilment events, never reconstructs stage history from current status alone. Preserve actor/source, occurrence time, source identity, version and evidence references needed to distinguish revision, explicit cancellation, production, shipment, receipt and completion. A later cancellation does not erase a previously reached milestone; current waiting state is a separate measure. Repeated commands/outbox deliveries count once. Supporting S47 order links recheck existing order permissions; analytics/AI cannot execute the state-change actions exposed here. Completion includes MFG-06's zero-balance exception, and shipment or delivery proof alone is not completion.

## 6. Key entities (mandatory)

| Entity | Attributes (from Input/Output fields) | Relationships |
| --- | --- | --- |
| Order | UUID, order_number (MFG-06 BR-017), customer_id, originating_journey_id? (MFG-11 validated attribution), buyer_type, buyer_organization_snapshot, buyer contact (MFG-06 BR-021), design_id/version, order design files (MFG-06 BR-022), quote_id, approved_sample_id?, policy_version, status, merge_opt_in, contract_id, batch_id?, cancelled_at?, cancellation_reason?, immutable address/quantity/price snapshots, tracking_number?, carrier?, shipped_at?, estimated_delivery_from?, estimated_delivery_to? (MFG-06 BR-018), delivery_evidence_verified_at?, auto_confirm_at?, received_at?, completed_at?, version, timestamps | Belongs to its Customer and one required Business Buyer or Individual order snapshot; linked to quote, approved physical sample, contract and optional batch; emits payment/refund/status events. Buyer details are commercial data, never tenant authority. |
| Order timeline event | Event ID, Order ID, prior/target status, actor/source, bound entity version/sample cycle where applicable, timestamp, request/idempotency reference | Belongs to one order; append-only. |
| Notification | Order ID, event type, recipients, read state | Created in the same transaction as the order mutation; in-app. The delivery email is sent separately after commit. |
| Cancellation request / refund | See MFG-06 entities CancellationRequest and OrderRefund | Shown on S35 and the S37 case page. |

## 7. Screens involved

| Screen ID | Screen name | Priority | Screen Spec file |
| --- | --- | --- | --- |
| S34 | My orders (cards, progress, next step) | Must | `screens/S34-customer-orders.md` |
| S35 | Customer order detail, cancellation request and refund status | Must | `screens/S35-customer-order-detail.md` |
| S36 | Staff order list: no page of its own, merged into S27/S28 (Sales Pipeline List view with order filters; `/admin/orders` redirects; owner answer C-04) | Must | `screens/S36-staff-orders.md` |
| S37 | Staff order detail: no page of its own, merged into S27/S28 (case page, Order tab; `/admin/orders/{id}` redirects; owner answer C-04) | Must | `screens/S37-staff-order-detail.md` |
| S43 | Contract tab | Could | MFG-09 contract boundary |
| S13 | Notifications | Must | Shared notification screen |

## 8. Success criteria (mandatory)

| SC ID | Criterion | How it is measured |
| --- | --- | --- |
| SC-001 | Every order read is limited to the actor's customer ownership or staff role/assignment scope and returns the stored snapshot. | Verify authorized and unauthorized customer/staff requests; inaccessible IDs return 404. |
| SC-002 | Only valid cancellation and fulfillment transitions commit, including under concurrent requests. | Exercise state-transition matrix and race tests; one winner, stale loser 409. |
| SC-003 | Notifications and refund requests are durable and deduplicated after order commit. | Inspect the notification inbox and refund rows for retries and duplicate commands. |
| SC-004 | Every cancellation path in US-2 gives the stated order status, request status, fee and refund. | Run US-2 criteria 1–7 and compare the order page, case page and payment rows. |
| SC-005 | Sales can open the orders of assigned customers but cannot perform any order action. | Call each staff action as Sales (403) and open an unassigned order (404). |

## 9. Assumptions

- Orders are made to order; cancellation does not restock inventory.
- MFG-06 is authoritative for settlement/refunds, and MFG-10 is authoritative for batch membership.
- Delivery proof/timer and refund policy are authoritative in MFG-06 BR-007/BR-013; this module must not restate different amounts or deadlines.
- The module is Must with the full MFG-06 rules; MFG-06 BR-019 is retired. Manual Sales Admin updates are the defined behavior, not an optional fallback.

## 10. Open questions

| # | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Resolved decisions: Group B author; course DBIZ 3; approved by Group B; no client approver; demo/course use only; priority Must. | No | Group B | Resolved |
| 2 | Should S36/S37 stay as separate screen IDs now that they open the Sales Pipeline (`docs/build/spec-sync.md` C-04)? | No | Group B | Resolved 2026-12-22 (owner answer C-04): no own page; recorded as merged into S27/S28. |
| 3 | Customer cancellation of orders from a design-service request or with a started sample (`docs/build/spec-sync.md` C-10). | No | Group B | Resolved 2026-12-22 (owner answer C-10): pay-then-confirm, US-2 criterion 9. |

## 11. Traceability to DBIZ2

The repository DBIZ2 baseline is [`docs/spec/docs/function-list.md`](../docs/function-list.md), section VII MFG-07. Each historical function ID below identifies a concrete source-table row and its linked use case/screen reference.

| Spec section | DBIZ2 source | Location |
| --- | --- | --- |
| 1–2 Scope and actors | Function List MFG-07 | Function entries; source identifiers retained in each FR |
| 3 Scenarios | UC-C08, UC-C07, UC-S04 | Use-case identifiers; resolved behavior in this specification |
| 4 Flow | Order lifecycle and MFG-06/MFG-10 events | Current module contracts described inline above |
| 5–6 FRs and entities | F-ORD-001..007 | Function List MFG-07; qualify cross-module function references with their module. |
| 7 Screens | S34, S35, S36, S37, S43, S13 | Screen list and current MFG-07 contract |

## Completion checklist

- [x] All seven MFG-07 functions are represented by FR rows and contracts.
- [x] Resolved access, cancellation, refund, batch, status and notification rules are recorded.
- [x] MVP priority and answered administrative inputs are reflected.
- [x] No unresolved placeholders remain.
- [x] Traceability identifies source module and local ID namespace.

Template source: DBIZ3 Product Design Package specification template.

DBIZ3, FTU.

### Shared staff status visibility

Use the Sales Pipeline order views (S36/S37) for both Sales Admin and assigned Sales. Assigned Sales can read the status and timeline of their current assigned-customer orders, including sample/design, contract, deposit/balance, production/shipping and receipt progress. Sales is read-only; only Sales Admin may run sample steps or advance `Confirmed→InProduction→Shipped`. Filter counts and all deep links enforce the same assignment at read time; reassignment immediately removes prior access. Read visibility adds no cancellation, contract administration, payment settlement, proof-verification or production-plan approval authority.
