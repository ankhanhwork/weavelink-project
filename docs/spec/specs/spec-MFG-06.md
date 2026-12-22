# Spec Document: Order & Payment

| Field | Value |
| --- | --- |
| Module ID | `MFG-06` |
| Module name | Order & Payment |
| Spec version | v2.2 (synced with website 2026-12-22) |
| Author (team member) | Group B |
| Date | 2026-09-26 |
| Status | Final Group B demo specification; client operating approval not claimed |
| Approved by (Client role) | Client approved, 2026-09-30 |
| DBIZ2 source | Historical IDs retained: Function List MFG-06; `F-PAY-001` .. `F-PAY-006`; `UC-C05`, `UC-C12`; active screens S30, S31, S32, S33, S34, S35, S36, S37 and S39, S38, S40, S41, S42, S13. |

---

## 1. Purpose and scope (mandatory)

MFG-06 manages the commercial lifecycle of a made-to-order Dony order. Dony does not sell ready-made inventory. Every order binds a Customer-owned digital design, garment specifications, size quantities, delivery details and an immutable price version.

The required business sequence is:

**approve digital design → prepare and send physical sample (required from 50 garments, optional below) → approve received sample → sign the contract → pay deposit → produce and deliver/receive goods → pay remaining balance → complete order.**

An order below 50 garments without a requested sample moves from digital approval straight to `PendingContract`.

The Customer declares on each order whether they buy as a Business Buyer (uniforms or garments for an organisation) or as an Individual (B2C: for themselves, family or a group, from 10 garments). Reseller Shop is retired for new orders (owner decision 2026-12-17); orders already stored as Reseller Shop keep that type and label. Buyer Organization data is descriptive customer/billing information, not a tenant or authorization boundary.

**In scope:** order entry points (new order, reorder, saved design on a product page); form prefill from the latest order; server quote; idempotent order creation with the order's own design files; explicit digital-design approval; physical-sample rules, preparation, dispatch, delivery record, response timer, approval or revision; transition to contract; Customer cancellation and cancellation requests with a service fee; separate DEPOSIT, BALANCE and SERVICE_FEE payment purposes; simulated payment and refund outcomes; reconciliation; receipt confirmation and auto-confirmation; overdue balance notice; order completion.

**Payment is a classroom simulation.** No bank, card network or VNPay is contacted. The payment screen creates a Pending attempt and the Customer chooses "Simulate success" or "Simulate failure"; refunds are recorded by Sales Admin with a simulated outcome. Notifications are in-app (S13). Creating an order also sends one confirmation email to its `contact_email` (owner decision 2026-12-22): it is sent once after the order is saved, is not retried, and a mail failure never blocks or changes the order. A sample revision sends no email.

**Out of scope:** authoring product rules is MFG-04; creating/delivering designs is MFG-05; staff order operations are MFG-07; contract rendering/signature is MFG-09; Batch production is MFG-10. Only Sales Admin may start/dispatch samples, record sample delivery, or advance orders to InProduction/Shipped. The design fee and the sample fee are order lines inside the contract total; they are collected on their own only as the SERVICE_FEE of a cancellation (BR-009, BR-013).

**Batch boundary:** an eligible quote may offer "Order alone" or "Join a batch" (S31, MFG-10 Batch v5.1). Joining requires accepting the current Batch policy; a batch order signs its contract and pays its deposit only after the batch closes. The v4 merge discount is no longer offered.

**Full rules are built.** Receipt auto-confirmation, the overdue balance notice, cancellation from `Confirmed` and simulated refunds are implemented, so the MVP simplifications of BR-019 are retired. The Sales Admin action "confirm receipt on the Customer's behalf" is kept (BR-007).

## 2. Actors (mandatory)

| Actor | Role in this module | Where it comes from |
| --- | --- | --- |
| Customer | Places and reorders orders; reviews quote; approves digital design and received physical sample; cancels or requests cancellation; pays deposit, balance and service fee (simulated); confirms receipt | UC-C05/UC-C12 and confirmed business flow |
| Sales Admin | Oversees all Dony orders; records sample preparation, dispatch and delivery; decides cancellation requests; cancels orders (optionally charging the service fee); reconciles payments and records simulated refund outcomes | MFG-06/MFG-07 role boundary |
| Sales | Read-only access to the orders of assigned customers in the Sales Pipeline case page; no sample, dispatch, cancellation, InProduction or Shipped mutations. | MFG-07 boundary |
| Payment simulator | Settles a Pending attempt as Succeeded or Failed when the Customer (or Sales Admin reconciliation) chooses the outcome; contacts no provider | Classroom payment contract |
| System | Locks versions, calculates amounts, persists state, runs the 5-minute order timer (receipt auto-confirmation, sample-response and balance-overdue notices) and writes timeline events and in-app notifications | MFG-06 function contract |
| MFG-09 | Generates and signs a contract only after physical-sample approval | Contract boundary |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1 (Must): Create order and approve the digital design

1. Given a signed-in Customer, the order form can be opened from My orders ("New order"), from "Order this design again" on a past order, or from "Order your saved design" on a product page. When a design cannot be ordered again, My orders shows why: Available, Resave (the product changed), ContactDony or Discontinued.
2. Given the Customer has placed an order before, when the order form opens, then buyer type, buyer details, contact and delivery fields are prefilled from the latest order; the Customer may change them.
3. Given an owned orderable design, per-size quantities whose total is at least the product MOQ (10) and at most the product capacity, a buyer type, and valid buyer contact and address, when the Customer requests a quote, then the server returns an integer-VND breakdown (merchandise subtotal, shipping, tax 0, design fee, sample fee, total, deposit preview) valid for 30 minutes. Below MOQ returns 422 `MOQ_NOT_MET`.
4. Given an Individual order above 99 garments, the form shows "Dony Sales will contact you to confirm this large individual order"; the order is not blocked.
5. Given a current quote, when submitted with an Idempotency-Key, then one order is created as `AwaitingDigitalApproval` with an `order_number` (BR-017) and immutable product, design, design-file, quantity, buyer, contact, address and price snapshots. An expired or used quote returns 409 `QUOTE_UNAVAILABLE`.
6. Given the Customer's first order and no open lead, when the order is created, then a Lead In is created for that Customer (MFG-08); with an open lead the order joins it.
7. Given `AwaitingDigitalApproval`, when the Customer approves the exact design version, then the order becomes `DigitalDesignApproved`, or `PendingContract` when the sample was skipped (an order below 50 garments without a requested sample).
8. If the design or price-driving rule changes before approval, the Customer must receive a replacement quote and review the new snapshot; the previous snapshot is never silently edited.

### US-2 (Must): Send and approve the physical sample

1. Given an order of 50 garments or more, the quote marks the sample Required and free. Below 50 the Customer may tick "Request a sample"; the quote then adds `sample_fee_vnd` = 2 × the product's 10–49 tier price + the order's material and print surcharges. Sample delivery is not part of the fee.
2. Given `DigitalDesignApproved`, when Sales Admin begins the sample, then a sample cycle becomes `InPreparation` and the order becomes `SampleInPreparation`; repeated commands replay the same result.
3. When the sample is dispatched, carrier, tracking number and the bound design version are required; the order becomes `SampleShipped`.
4. When Sales Admin records "sample delivered", the order shows "Answer by" = 23:59 (Asia/Ho_Chi_Minh) of the next working day. If the Customer has not answered by then, the order timer sends one `SampleResponseOverdue` notice to the Customer and Sales Admin; the order is not closed or cancelled automatically.
5. When the Customer approves the received sample, the order advances to `PendingContract`.
6. When the Customer requests a revision with a reason of 10–1000 characters, the sample becomes `RevisionRequested` and the order returns to `AwaitingDigitalApproval`. The Customer saves a revised design and requests a replacement sample quote; the first revision is free and each later revision adds one more sample fee. Approving before the replacement quote is accepted returns 409 `REVISED_DESIGN_REQUIRED`.
7. A sample tied to an obsolete design/order version cannot be approved; stale requests return 409 `SAMPLE_NOT_CURRENT` without a partial transition.

### US-3 (Must): Sign contract and pay the deposit

1. MFG-09 may generate a contract only for a `PendingContract` order; when a sample was made it must be Approved and the contract binds the same design, sample and total. Individual orders use the Active Individual contract template, without legal-entity or tax fields (MFG-09).
2. Signing (consent, typed full name, password re-entry and a 10-minute one-time code, MFG-09) changes the order from `PendingContract` to `AwaitingDeposit`.
3. `deposit_due_vnd = floor(contract_total_vnd × deposit_percent / 100)`; the current classroom `deposit_percent` is 50.
4. A DEPOSIT attempt can be created only by the owner of a signed contract and an `AwaitingDeposit` order; otherwise 409 `PAYMENT_NOT_AVAILABLE`. One Pending attempt exists per order and purpose; if the amount changed, 409 `PAYMENT_AMOUNT_CHANGED`.
5. On the payment screen (S40), "Simulate success" settles the deposit once and changes the order to `Confirmed`; "Simulate failure" marks the attempt Failed, keeps `AwaitingDeposit` and allows a new attempt. Settling an attempt twice returns 409 `PAYMENT_ALREADY_SETTLED`.
6. A batch order (MFG-10) signs and pays the deposit only after its batch closes.

### US-4 (Must): Deliver, collect the balance and complete

1. After deposit settlement, MFG-07 owns `Confirmed → InProduction → Shipped` and requires production/shipping evidence.
2. Given a `Shipped` order with verified delivery evidence, when the Customer confirms receipt, then `received_at` is stored, `balance_due_at` = receipt + 7 calendar days and the order becomes `DeliveredAwaitingBalance` (or `Completed` when the balance is zero). Without delivery evidence the action returns 409 `RECEIPT_NOT_AVAILABLE`.
3. Given verified delivery evidence and no Customer confirmation, when 3 calendar days pass, then the order timer confirms receipt automatically with `received_at` = the expiry time. The order page shows "Auto-confirms receipt" with that time. Sales Admin may also confirm receipt on the Customer's behalf.
4. `balance_due_vnd = contract_total_vnd − accepted_deposit_vnd − accepted_order_credit_vnd`, never below zero.
5. A BALANCE attempt can be created only for a `DeliveredAwaitingBalance` order. "Simulate success" changes the order to `Completed` exactly once.
6. Given `balance_due_at` has passed with a positive balance, the order timer sends one Overdue notice to the Customer and Sales Admin and the order page says the balance is overdue with no late fee. The order stays `DeliveredAwaitingBalance` and payable.

### US-5 (Must): Cancel an order

1. Given no captured payment, no design or sample fee, and the order in `AwaitingDigitalApproval`, `DigitalDesignApproved`, or `PendingContract` with the sample skipped, when the Customer gives a reason (1–500 characters) and confirms, then the order is cancelled at once and nothing is charged.
2. Otherwise, before `InProduction`, the Customer's cancellation creates a Pending cancellation request with the reason; the order does not move while the request is open. Only one request may be open (409 `CANCEL_REQUEST_OPEN`).
3. Sales Admin approves or rejects a Pending request. A rejection needs a note (1–500 characters) and the order continues.
4. Approval with a captured deposit cancels the order at once and refunds the deposit minus the fees owed (the refund is at least 1 VND). Approval without a captured payment and with fees owed creates a SERVICE_FEE payment due by the end of the next working day; the order is cancelled only when the Customer pays it. If it is not paid in time the request becomes Expired and the order continues. Approval with no fee cancels at once.
5. The Customer may withdraw a Pending or Approved request ("Keep my order"); an unpaid service-fee attempt is closed.
6. Sales Admin may cancel an order before `InProduction` with a reason; when the Customer did not answer a delivered sample, Sales Admin may tick "charge service fee", which creates the SERVICE_FEE payment for the Customer. Sales cannot cancel.
7. From `InProduction` onward cancellation returns 409 `CANCEL_NOT_ALLOWED`.

### US-6 (Must): Reconcile and refund captured payments

1. DEPOSIT, BALANCE and SERVICE_FEE are separate purposes; a settlement never applies to another purpose.
2. Cancelling an order with captured DEPOSIT or BALANCE creates one Pending refund per captured payment (less any retained fees). A service fee is never refunded.
3. Sales Admin records each refund outcome as Succeeded or Failed (a failure needs a 1–500 character reason). A Failed refund can be requested again; a settled refund returns 409 `REFUND_ALREADY_SETTLED`.
4. A deposit that succeeds after the order was cancelled is recorded as `LateDepositReceived` and a refund is requested; the order stays Cancelled.
5. Sales Admin can settle a Pending attempt from the payment detail screen (manual reconciliation) with a note; the same settlement rules apply.

### Edge cases

- Invalid address, quantities, sample evidence or stale versions return 422/409 without partial writes.
- Design approval, sample approval, contract signing, deposit settlement, production start, cancellation and batch assignment lock the order/version so only one conflicting transition commits.
- A Pending attempt stays Pending until a simulated outcome is chosen; Sales Admin can reconcile it.
- Customer receipt confirmation is idempotent; a foreign order/sample/payment ID returns 404.
- A buyer or company name never grants access; Customer ownership comes from the authenticated session.

## 4. Flows (mandatory)

### 4.1 Usage flow

```mermaid
flowchart LR
  Quote[S30, S31, S33 Server quote] --> Order[AwaitingDigitalApproval]
  Order --> Digital[Customer approves digital design]
  Digital -->|Sample skipped| Contract
  Digital --> Prepare[Sample InPreparation]
  Prepare --> Send[SampleShipped]
  Send --> SampleDecision{Customer approves received sample?}
  SampleDecision -->|Revision| Revise[RevisionRequested and revised design/quote]
  Revise --> Digital
  SampleDecision -->|Approve| Contract[PendingContract]
  Contract --> Sign[Contract signed on S35]
  Sign --> Deposit[S40 DEPOSIT payment]
  Deposit --> Confirmed[Confirmed]
  Confirmed --> Production[InProduction]
  Production --> Shipped[Shipped]
  Shipped --> Received[DeliveredAwaitingBalance]
  Received --> Balance[S40 BALANCE payment]
  Balance --> Complete[Completed]
```

### 4.2 Sequence for the main flow

The first sequence covers digital-design and physical-sample approval; section 4.3 continues with the two payment gates.

```mermaid
sequenceDiagram
  actor Customer
  actor Staff as Sales Admin
  participant UI as Order UI S33/S35/S37
  participant Order as Order Service
  participant DB as Order and Sample Store
  Customer->>UI: Submit current quote
  UI->>Order: quote version and idempotency key
  Order->>DB: Create AwaitingDigitalApproval order and snapshots
  Customer->>Order: Approve exact digital design version
  Order->>DB: Record evidence, DigitalDesignApproved
  Staff->>Order: Start and dispatch bound physical sample
  Order->>DB: InPreparation then SampleShipped with tracking
  Customer->>Order: Confirm receipt and approve or request revision
  alt Approved
    Order->>DB: Sample Approved, order PendingContract
  else Revision requested
    Order->>DB: Sample RevisionRequested, block contract/payment
  end
```

### 4.3 Sequence for deposit and balance payment

```mermaid
sequenceDiagram
  actor Customer
  participant UI as S40 Payment
  participant Payment as Payment Service
  participant DB as Order and Payment Store
  Customer->>UI: Pay DEPOSIT for Signed/AwaitingDeposit order
  UI->>Payment: order, purpose DEPOSIT, idempotency key
  Payment->>DB: Create/reuse exact Pending DEPOSIT attempt
  Customer->>UI: Simulate success or failure
  UI->>Payment: attempt, outcome
  Payment->>DB: Settle once; success makes order Confirmed
  Note over DB: MFG-07 produces, ships and records receipt
  Customer->>UI: Pay BALANCE for DeliveredAwaitingBalance order
  UI->>Payment: order, purpose BALANCE, idempotency key
  Payment->>DB: Create/reuse exact Pending BALANCE attempt
  Customer->>UI: Simulate success or failure
  UI->>Payment: attempt, outcome
  Payment->>DB: Settle once; success makes order Completed
  Payment-->>UI: Authoritative receipt/state
```

## 5. Functional requirements (mandatory)

| FR ID | DBIZ2 Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-PAY-001 | Render the Customer's order form and current order workflow, including digital-design, physical-sample, contract, deposit, delivery and balance gates; offer order entry from My orders, "Order this design again" and "Order your saved design", show why a design cannot be reordered, and prefill buyer, contact and delivery fields from the latest order. | Customer | Must |
| FR-002 | F-PAY-002 | Recompute a 30-minute quote from authoritative product/design versions, quantities, buyer type, sample choice and address, with sample fee and deposit preview. A quote carries no merge discount; an eligible quote may continue to the MFG-10 batch choice (S31). | Customer | Must |
| FR-003 | F-PAY-003 | Atomically create one `AwaitingDigitalApproval` order with its own design files and buyer contact, create a Lead In when the Customer has no open lead, and control idempotent digital-design and physical-sample transitions (begin, dispatch, record delivery, approve, request revision) using immutable versioned evidence. | Customer / Sales Admin | Must |
| FR-004 | F-PAY-004 | Initiate one payable DEPOSIT, BALANCE or SERVICE_FEE attempt only when the matching order gate is satisfied, and settle it as Succeeded or Failed through the simulated outcome. | Customer | Must |
| FR-005 | F-PAY-005 | Settle each attempt once by purpose, let Sales Admin reconcile a Pending attempt with a note (S41/S42), request a refund for each captured payment of a cancelled order, and record each refund's simulated outcome. | Customer / Sales Admin / System | Must |
| FR-006 | F-PAY-006 | Show the owner authoritative workflow, payment, receipt, refund, cancellation-request and outstanding-balance state, the order's design files and the next action. | Customer | Must |
| FR-007 | F-PAY-007 (DBIZ3 extension) | Let the Customer cancel an order directly when nothing chargeable has happened, otherwise file one cancellation request; let Sales Admin approve or reject it; collect owed fees as SERVICE_FEE or retain them from the deposit refund (BR-013). | Customer / Sales Admin | Must |
| FR-008 | F-PAY-008 (DBIZ3 extension) | Run the order timer every 5 minutes: auto-confirm receipt 3 days after verified delivery evidence, send one sample-response overdue notice and one balance overdue notice, and expire unpaid approved cancellation requests. | System | Must |

### 5.1 Input / Output contract

| FR ID | Input field | Type | Required | Output field | Type | Notes / validation |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | session, product_id, design_id, optional order_id (reorder) | Session / UUID | Yes | S30/S35 workflow model, prefill values, reorder availability | ViewModel | Owned orderable design; Published Dony product base; no ready-made stock. Reorder availability: Available, Resave, ContactDony, Discontinued. |
| FR-002 | size quantities (total >= MOQ 10 and <= capacity), buyer_type (BusinessBuyer or Individual), buyer details, contact_phone, contact_email, signer_position (Business Buyer), citizen ID (Individual, 12 digits), recipient and delivery address, sample_requested (below 50), fabric/colour/print method/side choices and replaced files, current design/product versions | Integers / enum / strings / boolean / versions | Yes | quote, price breakdown (subtotal, shipping, tax, design fee, sample fee, total), deposit preview, expiry | Object | Reject below MOQ (422 `MOQ_NOT_MET`). Business Buyer requires legal name, tax ID and billing address; Individual uses the account full name and no tax ID. Expires after 30 minutes; money is integer VND; stale rules require a replacement quote. |
| FR-003 | action, order_id/quote_id, design/sample/order expected versions, evidence, tracking, Idempotency-Key | Enum / UUIDs / versions / object / key | By action | order, sample, timeline and next gate | Object | Customer actions: create order, approve-digital, confirm-sample, request-sample-revision (reason 10–1000 characters). Sales Admin actions: begin-sample, dispatch-sample (carrier, tracking, optional BR-018 range), record-sample-delivered. Revision reuses the order with new design/quote versions. create order assigns `order_number` under BR-017. |
| FR-004 | order_id, purpose, Idempotency-Key; then payment_attempt_id and outcome | UUID / DEPOSIT, BALANCE or SERVICE_FEE / key / Succeeded or Failed | Yes | attempt_id, purpose, exact amount, status, mode Demo, order status | Object | DEPOSIT requires a signed contract and `AwaitingDeposit`; BALANCE requires `DeliveredAwaitingBalance`; SERVICE_FEE requires a Pending fee attempt on an approved cancellation request or a cancelled order. One Pending attempt per order/purpose. |
| FR-005 | attempt_id + outcome + note (reconcile), or order_id (request refunds), or refund_id + outcome + failure_reason (settle refund) | IDs / enum / text | Yes | payment/refund state and order transition | Object | Sales Admin only. Refund captured DEPOSIT/BALANCE only; a Failed refund needs a 1–500 character reason. Payment references are shown masked (`SIM••••••XXXX`). |
| FR-006 | order_id or attempt_id, session | UUID / session | Yes | workflow timeline, payment summary by purpose, receipt/refund state, cancellation request, design files | Object | Owner or authorized Dony staff; a foreign ID returns 404; citizen ID shown as last four digits. |
| FR-007 | order_id, action cancel / withdraw-cancellation, reason, expected_version; Sales Admin: request_id, decision approve/reject, note; cancel-order with reason and charge_service_fee | UUID / enum / text / version / boolean | By action | order status, cancellation request status, fee, refund requests | Object | Reason 1–500 characters. Errors: 409 `CANCEL_NOT_ALLOWED`, `CANCEL_REQUEST_OPEN`, `NO_OPEN_CANCEL_REQUEST`, `REQUEST_NOT_PENDING`, `VERSION_CONFLICT`; 422 `REASON_REQUIRED` for a rejection without note. |
| FR-008 | none (scheduled) | - | - | timeline events and notifications | Events | Events: receipt auto-confirmed, `SampleResponseOverdue`, balance Overdue, cancellation request Expired. Each notice is sent once per order. |

### 5.2 Business rules

| Rule ID | Rule | Why it exists |
| --- | --- | --- |
| BR-001 | Order progression is `AwaitingDigitalApproval → DigitalDesignApproved → SampleInPreparation → SampleShipped → PendingContract → AwaitingDeposit → Confirmed → InProduction → Shipped → DeliveredAwaitingBalance → Completed`; an order whose sample is Skipped goes from `AwaitingDigitalApproval` straight to `PendingContract`; sample revision returns through a new design/quote approval cycle; `Cancelled` is reachable before `InProduction`. | Make every customer and production commitment explicit. |
| BR-002 | Digital approval binds the exact design/product versions. A physical sample is Required and free from 50 garments for every buyer type; below 50 it is optional (Requested or Skipped). When a sample is made, its approval binds the exact sample and design versions and only then may a contract be generated. | Prevent production or payment against an unapproved design/sample. |
| BR-003 | Contract signature moves `PendingContract → AwaitingDeposit`; verified deposit moves `AwaitingDeposit → Confirmed`; verified balance moves `DeliveredAwaitingBalance → Completed`. The only completion exception is the authoritative zero-balance path in US-4 and the transition table; staff cannot manually perform a paid/completed transition. | Separate legal acknowledgement, deposit and final settlement. |
| BR-004 | Deposit uses the signed contract's versioned `deposit_percent` (current classroom value 50%). Balance is contract total less accepted deposit and accepted credits; the client never supplies either amount. | Prevent amount manipulation and rounding drift. |
| BR-005 | DEPOSIT, BALANCE and SERVICE_FEE use distinct attempts. One Pending attempt exists per order/purpose; the same Idempotency-Key and payload replays, a changed amount returns 409 `PAYMENT_AMOUNT_CHANGED`. | Prevent double collection and purpose confusion. |
| BR-006 | Only the server settles an attempt (the Customer's simulated outcome or Sales Admin reconciliation); an attempt is settled once. A deposit that succeeds on a Cancelled order is recorded and refunded without restoring the order. | Preserve financial truth. |
| BR-007 | Delivery evidence is either a carrier tracking event/status showing delivered, independently checked by Sales Admin, or a signed proof-of-delivery asset/reference recorded by Sales Admin with verified-delivered timestamp. Recording verified evidence does not itself change the order from `Shipped`; it starts a 3-calendar-day auto-confirmation timer and the Customer is notified. Customer confirmation before expiry immediately records `received_at` and advances to `DeliveredAwaitingBalance`; Sales Admin may also confirm on the Customer's behalf; otherwise the order timer does so at expiry. There is no dispute action, dispute state or timer pause. `Shipped` alone never enables BALANCE payment. | Separate delivery evidence, receipt and the balance-payment gate. |
| BR-008 | The accepted Complex design fee is allocated once to the first order from its delivered design lineage. It is included as a separate, non-discountable line in `contract_total_vnd`, deposit and balance proportions. While the fee-bearing order has not reached `InProduction`, another order from that design lineage is blocked with `409 DESIGN_FEE_ORDER_PENDING`; after `InProduction`, later orders from that lineage have fee 0. Cancellation releases the allocation only after every captured payment is refunded, and never when the design fee was charged as a service fee. | Prevent duplicate design-fee collection or bypass while preserving the S33 pending-order rule. |
| BR-009 | Active payment purposes are DEPOSIT, BALANCE and SERVICE_FEE. The design fee and sample fee are order lines inside the contract total; they are collected on their own only as SERVICE_FEE when the Customer stops the order (BR-013). A service fee is never refunded. | Keep payment aligned with the agreed commercial flow. |
| BR-010 | Each committed lifecycle or financial transition appends an order timeline event and in-app notifications; notification failure never rolls back the transition. Staff see one grouped notification line per order (MFG-01). | Provide traceability and reliable communication. |
| BR-011 | Retired 2026-12-22 — the v4 merge discount and flexible terms are replaced by MFG-10 Batch v5.1: an eligible quote offers "Order alone" or "Join a batch" (S31) under the accepted Batch policy; batch pricing and dates follow MFG-10. Orders already accepted under v4 keep their snapshot. | Keep price, calendar and commercial promise consistent. |
| BR-012 | `merchandise_subtotal_vnd` uses MFG-04's aggregate-quantity volume tier and per-garment option surcharges. `shipping_vnd` is one flat amount per order from MFG-12 System Configuration (30000 VND when not configured); `tax_vnd=0` for this classroom demo only (shown as "Demo tax") and is not a claim about statutory tax/VAT obligations. `design_fee_vnd` is the accepted MFG-05 fee under BR-008; `sample_fee_vnd` follows BR-015. `total_vnd = merchandise_subtotal_vnd - merge_discount_vnd + shipping_vnd + tax_vnd + design_fee_vnd + sample_fee_vnd`; new quotes have `merge_discount_vnd=0`. Persist each line as an immutable quote/order/contract snapshot. | Define each checkout amount. |
| BR-013 | **Cancellation and service fee.** The Customer cancels at once only when nothing chargeable happened: no captured payment, no design or sample fee, and the order in `AwaitingDigitalApproval`, `DigitalDesignApproved`, or `PendingContract` with the sample skipped. In every other case before `InProduction` the Customer files one cancellation request (Pending → Approved, Rejected, Withdrawn, Expired or Completed). Fees owed = design fee + paid-sample fee + the cost of a free sample already dispatched (1 garment at the 10–49 price plus the order's surcharges); sample delivery is never charged. On approval: with a captured deposit the order is cancelled and the fees are kept out of the refund (refund at least 1 VND); without a captured payment and with fees owed a SERVICE_FEE attempt is created and the order is cancelled when it is paid by the end of the next working day (Asia/Ho_Chi_Minh), otherwise the request expires and the order continues; with no fee the order is cancelled at once. Sales Admin may cancel by itself at no charge, or with "charge service fee" when the Customer did not answer a delivered sample. Every other captured payment is refunded in full. Cancellation is prohibited from `InProduction` onward. | Charge only for work Dony has done and keep refunds deterministic. |
| BR-014 | `balance_due_at = received_at + 7 calendar days`; `received_at` is the Customer's (or Sales Admin's) receipt confirmation or the BR-007 auto-confirmation time. After the deadline with a positive balance the order is shown as overdue and one Overdue notice goes to the Customer and Sales Admin; no late fee, no auto-cancel, no completion. | Overdue is a payment substate, not cancellation or completion. |
| BR-015 | **Sample fee and revisions.** A requested sample below 50 garments costs `sample_fee_vnd` = 2 × the product's 10–49 tier price + the order's material and print surcharges, added to the order and contract total and paid with the deposit and balance; delivery of the sample is paid by the Customer outside the fee. A revision request carries a reason and creates a new design/quote/sample cycle on the same order; the previous sample and design remain auditable. The first revision is free; each later revision adds one more sample fee through the replacement quote. There is no revision cap. | Make revision and price-change behavior deterministic while preserving the agreed order. |
| BR-016 | Checkout uses the Published Dony catalog. Quotes read the shipping amount from MFG-12 configuration and fall back to 30000 VND, so a quote still works when nothing is configured. | Keep the quote runnable without extra configuration. |
| BR-017 | Each order receives a customer-visible `order_number` in the same transaction that creates it. Format: `SO-{YYYY}-{NNNN}`, where `YYYY` is the Asia/Ho_Chi_Minh year of `created_at` and `NNNN` is a per-year ascending sequence zero-padded to at least four digits (for example `SO-2026-0428`; `SO-2026-10000` after 9999). The number is globally unique, immutable, never reused (including after cancellation) and may contain gaps. An idempotent create replay returns the original number, and a sample-revision cycle keeps it. `order_number` is for display, exact-match search and correspondence only; routes, APIs and authorization always use `order_id`. | Give people a readable order reference without replacing the UUID authority. |
| BR-018 | When dispatching a physical sample, and when shipping goods under MFG-07, Sales Admin may record an optional informational `estimated_delivery_from`/`estimated_delivery_to` date range (Asia/Ho_Chi_Minh dates; `from` ≥ dispatch/shipment date; `to` ≥ `from`). It may be updated while that shipment is `SampleShipped` or `Shipped`, with expected version and audit. It never drives order status, the BR-007 receipt timer, the BR-014 balance deadline, analytics or any commercial commitment. Screens label it "Estimated by Dony" and omit it when absent; the system never computes or infers it. | Show carrier guidance without inventing a production or delivery lead-time rule. |
| BR-019 | Retired 2026-12-22 — the MVP simplifications are replaced by the built full rules: cancellation up to `Confirmed` (BR-013), simulated refunds (US-6), the receipt auto-confirmation timer (BR-007) and the overdue notice (BR-014). Sales Admin confirmation on the Customer's behalf remains under BR-007. | Record that the full rules are in force. |
| BR-020 | **Sample response timer.** When Sales Admin records the sample as delivered, the Customer should approve or request a revision by 23:59 (Asia/Ho_Chi_Minh) of the next working day. After that the order timer sends one `SampleResponseOverdue` notice to the Customer and Sales Admin; it never closes the order. The Customer can still answer until the order is cancelled. A new sample cycle clears the delivery record. | Give the Customer a clear deadline while leaving the decision to Sales Admin. |
| BR-021 | **Buyer type and contact.** Each order records buyer type (Business Buyer or Individual), prefilled from the latest order, without changing the profile. It keeps the buyer's `contact_phone` and `contact_email` apart from the recipient's name and phone; a Business Buyer order keeps `signer_position`; an Individual order keeps a 12-digit citizen ID stored apart from the order and shown only as the last four digits. These details cannot be edited after ordering. Orders placed before 2026-12-18 have none of them. | Give the contract the correct party without exposing personal data. |
| BR-022 | **Order design files.** An order keeps its own design files (front image, back image, logos, technical drawing and other final files) and its fabric, colour, print method and print side. On the order form the Customer may change these choices and replace an image or logo with an own upload; the order shows which ones the Customer changed. Later changes in My designs never change a placed order. | Keep production bound to what was ordered. |
| BR-023 | **Order creates a lead.** A Customer's order without an open lead creates a Lead In for that Customer (MFG-08); an order from a design-service request joins that request's lead. | Every order is visible in the Sales Pipeline. |

**Order transition reference (canonical for order status; payment-attempt status is separate):**

| From | To | Event / actor | Guard and effect |
|---|---|---|---|
| `AwaitingDigitalApproval` | `DigitalDesignApproved` | Approve digital design / Customer | Confirm exact current design and quote version; append approval evidence. |
| `AwaitingDigitalApproval` | `PendingContract` | Approve digital design / Customer | Sample Skipped (below 50 garments, not requested); event `SampleSkipped`. |
| `DigitalDesignApproved` | `SampleInPreparation` | Start sample / Sales Admin | Verify current order and design; create bound sample cycle. |
| `SampleInPreparation` | `SampleShipped` | Dispatch sample / Sales Admin | Record carrier, tracking and dispatch timestamp for the bound sample; optional BR-018 estimated delivery range. Recording delivery later starts the BR-020 timer without changing status. |
| `SampleShipped` | `PendingContract` | Approve received sample / Customer | Confirm sample receipt and approval for the exact current sample/design. |
| `SampleShipped` | `AwaitingDigitalApproval` | Request sample revision / Customer | Require reason; mark sample `RevisionRequested`; create a new immutable design/quote cycle on the same order; retain prior evidence and block contract/deposit. |
| `PendingContract` | `AwaitingDeposit` | Acknowledge current contract / Customer | MFG-09 records required release-scope evidence against current contract and approved sample. |
| `AwaitingDeposit` | `Confirmed` | Deposit settles / Payment service | Simulated Succeeded outcome for the exact Pending DEPOSIT attempt. |
| `Confirmed` | `InProduction` | Explicit human start / Sales Admin | Revalidate readiness and versions. Batch orders start through MFG-10. The scheduler has no production-transition authority. |
| `InProduction` | `Shipped` | Ship goods / Sales Admin | Record carrier, tracking and shipment timestamp; optional BR-018 estimated delivery range. |
| `Shipped` | `DeliveredAwaitingBalance` | Confirm receipt / Customer | Requires verified delivery evidence; record receipt timestamp; zero balance goes to `Completed`. |
| `Shipped` | `DeliveredAwaitingBalance` | Confirm receipt on Customer's behalf / Sales Admin | Requires previously recorded verified delivery evidence; record `received_at`, acting staff ID and evidence reference; audited. |
| `Shipped` | `DeliveredAwaitingBalance` | Auto-confirm / order timer | Only after Sales Admin records verified delivery evidence and 3 calendar days elapse without Customer confirmation; record the expiry time as `received_at`. There is no dispute branch. |
| `DeliveredAwaitingBalance` | `Completed` | Balance settles / Payment service | Simulated Succeeded outcome for the exact Pending BALANCE attempt; zero balance completes without an attempt. |
| `AwaitingDigitalApproval`, `DigitalDesignApproved`, `PendingContract` (sample skipped) | `Cancelled` | Cancel / owning Customer | Only when nothing chargeable happened (BR-013); reason 1–500 characters. |
| Any state from `AwaitingDigitalApproval` to `Confirmed` | `Cancelled` | Approve cancellation request / Sales Admin, or SERVICE_FEE paid / Customer | BR-013: approval with a captured deposit or with no fee cancels at once; otherwise the paid service fee completes the cancellation. Contracts are voided, the order leaves its batch, refunds are requested. |
| Any state from `AwaitingDigitalApproval` to `Confirmed` | `Cancelled` | Cancel / Sales Admin | Reason required; optional "charge service fee". Sales cannot cancel. |

### Analytics evidence integration (MFG-11)

For MFG-11/F-DA-004, successful eligible S30 rendering supplies `checkout_started`; quote requests, stale quotes and validation failures do not create orders. When a validated journey reference exists, carry it through quote retries and committed order creation under MFG-11's attribution contract; missing or invalid analytics correlation is recorded as unknown and must not block a valid commercial operation or grant ownership. Payment/idempotency/quote rules remain authoritative.

Project committed digital/sample approval, cycle revision, accepted deposit/balance, receipt, completion and refund evidence with original event ID/time and bound versions. Keep sample-cycle identity for rework duration. Browser return, Pending/Failed attempts, repeated notifications and duplicate/late receipts are not additional conversions. Zero balance still emits authoritative completion without a payment attempt; receipt source distinguishes Customer confirmation from the scheduled auto-confirmation. Verified delivery proof starts the timer and is not itself receipt. Analytics consumes timeline/outbox evidence asynchronously; no metric/model request participates in settlement or changes the order lifecycle. See [MFG-11](spec-MFG-11.md#54-event-evidence-and-instrumentation).

## 6. Key entities (mandatory)

| Entity | Attributes (from Input/Output fields) | Relationships |
| --- | --- | --- |
| Quote | id, customer_id, originating_journey_id? (validated analytics correlation), buyer_type, buyer_organization_snapshot, design/product IDs and versions, quantities, address, quote_purpose (Initial or SampleRevision), revision_cycle?, merchandise subtotal, merge_discount_vnd (0 for new quotes), shipping, tax, design fee, sample_choice (Required/Requested/Skipped), sample_fee_vnd, total, deposit preview, expires_at (30 minutes), consumed_at | Server-computed, customer-owned and consumed once; buyer snapshot is never authorization or tenant scope. |
| BuyerOrganization snapshot | buyer_type (BusinessBuyer, Individual; legacy ResellerShop), legal_name, tax_id, billing_address, contact_phone, contact_email, signer_position? | New orders are Business Buyer or Individual (tax_id empty for Individual). Copied immutably to Quote, Order and Contract. Customer-provided commercial context, not login, role, tenant or authorization data. |
| Order | id, order_number, customer_id, originating_journey_id? (immutable validated analytics attribution), buyer_type, buyer_organization_snapshot, design/product/quote versions, status, price/address/quantity snapshots, approved_sample_id?, contract_id?, deposit_percent, contract_total_vnd, accepted_deposit_vnd, accepted_order_credit_vnd, balance_due_vnd, balance_due_at, sample_choice, sample_fee_vnd, design_fee_vnd, current_sample_cycle, sample_delivered_at?, sample_response_due_at?, received_at?, received_by_staff_id?, cancelled_at?, cancellation_reason?, cancelled_from_status?, version, timestamps | Made-to-order aggregate linked to required buyer snapshot, sample, contract, two payment purposes, fulfilment and optional merge batch. `order_number` follows BR-017. Optional BR-018 delivery estimates are recorded per shipment: on ProductionSample for the sample and with the MFG-07 goods-shipment fields for the order; there is no computed order-level estimate. |
| ProductionSample | id, order_id, design_id/version, status InPreparation/Shipped/Approved/RevisionRequested, carrier?, tracking_number?, sent_at?, estimated_delivery_from?, estimated_delivery_to?, received_at?, approved_at?, feedback?, evidence, version | One current version per sample cycle; contract must reference the Approved version. |
| PaymentTransaction | id, order_id, customer_id, purpose DEPOSIT/BALANCE/SERVICE_FEE, amount_vnd, currency VND, status Pending/Succeeded/Failed, mode Demo, settled_at?, reconciled_by_user_id?, reconciliation_note? | One Pending attempt per order/purpose; masked reference `SIM••••••XXXX`. |
| OrderRefund | refund_id, order_id, payment_attempt_id, amount_vnd, status Pending/Succeeded/Failed, failure_reason?, requested_by, settled_by, timestamps | One per captured DEPOSIT/BALANCE payment of a cancelled order; amount may be reduced by retained fees (never below 1 VND). |
| CancellationRequest | request_id, order_id, requested_by_user_id, reason, status Pending/Approved/Rejected/Withdrawn/Expired/Completed, fee_vnd, retained_from_deposit_vnd, pay_due_at?, decided_by_user_id?, decision_note?, timestamps | At most one Pending or Approved request per order (BR-013). |
| OrderDesignFiles | order_id, front_asset_id, back_asset_id, logo_asset_ids, drawing_asset_id?, extra_asset_ids, customer_changed | The order's own files and print choices (BR-022). |
| OrderBuyerId | order_id, citizen_id | Individual orders only; read by the owner and by Staff who may read the order; shown as last four digits (BR-021). |
| OrderTimelineEvent | event_id, order_id, prior_status, target_status, actor/event source, bound entity version/sample cycle where applicable, evidence reference, occurred_at | Append-only audit of business transitions. |

## 7. Screens involved

| Screen ID | Screen name | Priority | Screen Spec file |
| --- | --- | --- | --- |
| S30 | Create made-to-order order and quote | Must | `screens/S30-create-order.md` |
| S31 | Batch choice: Order alone or Join a batch (MFG-10) | Should | `screens/S31-production-option.md` |
| S33 | Quote and order summary | Must | `screens/S33-order-summary.md` |
| S34 | My orders: cards with progress, next action, reorder | Must | `screens/S34-customer-orders.md` |
| S35 | Customer order detail: design/sample approval, contract signing, cancellation request, receipt and payment gates | Must | `screens/S35-customer-order-detail.md` |
| S36 | Staff order list (opens the Sales Pipeline List view; see C-04) | Must | `screens/S36-staff-orders.md` |
| S37 | Dony order detail (Sales Pipeline case page, Order tab): sample, cancellation decision, refunds and fulfilment evidence | Must | `screens/S37-staff-order-detail.md` |
| S39, S38 | Contract generation by Sales Admin; Customer reviews and signs on S35 | Must | MFG-09 boundary |
| S40 | Simulated payment of deposit, balance or service fee | Must | `screens/S40-order-payment.md` |
| S41, S42 | Payment list, detail, reconciliation and refund outcomes (`/admin/payments`) | Should | `screens/S41-payment-transactions.md`, `screens/S42-payment-transaction-detail.md` |
| S13 | Lifecycle/payment notifications | Must | Shared notification panel |

## 8. Success criteria (mandatory)

| SC ID | Criterion | How it is measured |
| --- | --- | --- |
| SC-001 | No contract, deposit, production, balance or completion occurs before its preceding design/sample/delivery gate. | Exercise every transition and skipped-transition attempt. |
| SC-002 | Deposit plus balance and credits reconcile exactly to the signed contract total without duplicate settlement. | Compare stored integer-VND amounts and provider events for success, retry, duplicate and refund cases. |
| SC-003 | Every approved physical sample is traceable to the exact design and signed contract version used for production. | Compare sample, order and contract snapshot IDs/hashes. |
| SC-004 | Delivery is recorded before balance collection, and Completed means the balance is zero and all accepted settlements are authoritative. | Test Shipped, receipt, zero-balance, successful, failed and overdue balance cases. |
| SC-005 | Quote amounts follow BR-012 and BR-015: an order of 49 garments with "Request a sample" has `sample_fee_vnd` = 2 × the 10–49 price + surcharges; 50 garments has a free Required sample; total = subtotal + shipping + design fee + sample fee. | Request quotes at 49 and 50 garments and compare each line. |
| SC-006 | Cancellation follows BR-013 in every case: free direct cancel, request rejected, approved with deposit (refund = captured − fees, at least 1 VND), approved without payment (SERVICE_FEE paid → Cancelled; unpaid after the deadline → Expired, order continues), withdrawn. | Run each case and check order status, request status, payment attempts and refunds. |
| SC-007 | The order timer acts once: receipt auto-confirmed 3 days after verified evidence, one sample-response overdue notice, one balance overdue notice; none of them cancels an order. | Move the clock past each deadline and run the timer twice. |

## 9. Assumptions

- Dony manufactures only after customer-specific design and physical-sample approval; no finished-goods inventory is sold.
- Current classroom deposit policy is 50%, stored as a versioned contract snapshot rather than a hard-coded client value.
- A free sample's cost and a paid sample's fee are charged on their own only when the Customer cancels (BR-013); delivery of a sample is paid by the Customer.
- The 30-day validity of an approved sample for a new order is not built.
- The classroom balance deadline is 7 calendar days from recorded Customer receipt or automatic receipt confirmation per BR-014; it is snapshotted into the contract.
- Payment is simulated; no provider credentials are needed. The order timer runs every 5 minutes (pg_cron).

## 10. Open questions

| # | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Is the required commercial order of digital approval, physical sample, deposit, delivery and balance payment decided? | No | Group B | Resolved in sections 1, 3 and 5.2. |
| 2 | Is a separate sample/design-service payment required? | No | Group B | Resolved: the fees are inside the order total; they are collected on their own only as SERVICE_FEE on cancellation (BR-009, BR-013). |
| 3 | An order from a design-service request, or one with a sample started, cannot be cancelled by the Customer on the website (see `docs/build/spec-sync.md` C-10). | No | Group B | Open |

## 11. Traceability to DBIZ2

The repository DBIZ2 baseline is [`docs/spec/docs/function-list.md`](../docs/function-list.md), section VI MFG-06. Each historical function ID below identifies a concrete source-table row and its linked use case/screen reference.

| Spec section | DBIZ2 source | Location |
| --- | --- | --- |
| Scope and actors | MFG-06 Function List MFG-06 | `F-PAY-001`–`F-PAY-006`; expanded with the confirmed sample/deposit/balance flow. |
| Scenarios | UC-C05, UC-C12 | Order finalization and payment, now expressed as three payment purposes. |
| Flow | SD-07 and SD-09 | Sections 4.1–4.3; companion architecture sequences require the same lifecycle. |
| Requirements/entities | `F-PAY-001`–`F-PAY-006`; `F-PAY-007`, `F-PAY-008` (DBIZ3 extension) | Sections 5–6 preserve all six historical function IDs; FR-007 and FR-008 are F-PAY-007 and F-PAY-008. |
| Screens | S30, S31, S33, S34, S35, S36, S37, S39, S38, S40, S41, S42, S13 | Section 7. |

## Completion checklist

- [x] Digital design, physical sample, contract, deposit, delivery and balance gates are explicit.
- [x] Status transitions, evidence, retries, concurrency and failure outcomes are defined.
- [x] DEPOSIT and BALANCE payment purposes reconcile to the signed contract total; SERVICE_FEE is collected only on cancellation.
- [x] Business Buyer and Individual (and legacy Reseller Shop) remain Customer contexts rather than tenants.
- [x] Cancellation, service fee and refund rules are explicit and testable.
