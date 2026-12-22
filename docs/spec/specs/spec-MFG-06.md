# Spec Document: Order & Payment

| Field | Value |
| --- | --- |
| Module ID | `MFG-06` |
| Module name | Order & Payment |
| Spec version | v2.5 (owner answers 2026-12-22, C-28, C-30, C-31, C-32, C-37, C-40, C-42: new sample made by Sales Admin, free sample charged on cancellation, cancellation fee recorded as SERVICE_FEE); v2.4 (spec sync 3 (code at `4a17a2ec`, 2026-12-22): no sample-revision form on the website, sleeve images on orders); v2.3 (spec sync 2 with the code at `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long): digital approval at ordering, Dony quote requests, logo print check, pay-then-confirm cancellation); owner answers 2026-12-22 (C-03) |
| Author (team member) | Group B |
| Date | 2026-09-26 |
| Status | Final Group B demo specification; client operating approval not claimed |
| Approved by (Client role) | Client approved, 2026-09-30 |
| DBIZ2 source | Historical IDs retained: Function List MFG-06; `F-PAY-001` .. `F-PAY-006`; `UC-C05`, `UC-C12`; active screens S30, S31, S32, S33, S34, S35, S36, S37 and S39, S38, S40, S41, S42, S13. |

---

## 1. Purpose and scope (mandatory)

MFG-06 manages the commercial lifecycle of a made-to-order Dony order. Dony does not sell ready-made inventory. Every order binds a Customer-owned digital design, garment specifications, size quantities, delivery details and an immutable price version.

The required business sequence is:

**order the exact saved design (this records the digital-design approval) → prepare and send physical sample (required from 50 garments, optional below) → approve received sample → sign the contract → pay deposit → produce and deliver/receive goods → pay remaining balance → complete order.**

An order below 50 garments without a requested sample starts at `PendingContract`.

**No separate digital approval step (owner decision 2026-12-22).** The Customer orders the exact saved design, so placing the order records the digital approval automatically: the order starts at `DigitalDesignApproved`, or at `PendingContract` (with a `SampleSkipped` event) when there is no sample. The automatic `DigitalDesignApproved` event is kept for reporting but is not shown in the order's Activity and sends no notification. `AwaitingDigitalApproval` is now used only by orders placed before this change and by orders that were already in a Customer revision cycle, which keep the "Approve digital design" action.

**Above product capacity (owner decisions 2026-12-21).** When the total quantity is above the product's maximum per order, there is no automatic price: the order form sends a quote request to Dony. A Sales Admin enters a total price, which is valid for 7 days. The Customer then orders at exactly that total from "My quote requests" (`/quote-requests`); the normal summary (S33) and order creation follow. A Dony price is for that order alone: no batch and no flexible offer. Automatic web quotes keep their 30-minute validity.

The Customer declares on each order whether they buy as a Business Buyer (uniforms or garments for an organisation) or as an Individual (B2C: for themselves, family or a group, from 10 garments). Buyer Organization data is descriptive customer/billing information, not a tenant or authorization boundary.

**In scope:** order entry points (new order, reorder, saved design on a product page); form prefill from the latest order; server quote; Dony quote requests above product capacity; logo print-quality check before ordering; idempotent order creation with the order's own design files and automatic digital-design approval (explicit approval only for older orders and sample revisions); physical-sample rules, preparation, dispatch, delivery record, response timer, approval, a new sample made by Sales Admin (the Customer agrees the change with Dony outside the website); transition to contract; Customer cancellation, cancellation requests with a service fee and pay-then-confirm cancellation; separate DEPOSIT, BALANCE and SERVICE_FEE payment purposes; simulated payment and refund outcomes; reconciliation; receipt confirmation and auto-confirmation; overdue balance notice; order completion.

**Payment is a classroom simulation.** No bank, card network or VNPay is contacted. The payment screen creates a Pending attempt and the Customer chooses "Simulate success" or "Simulate failure"; refunds are recorded by Sales Admin with a simulated outcome. Notifications are in-app (S13). Creating an order also sends one confirmation email to its `contact_email` (owner decision 2026-12-22): it is sent once after the order is saved, is not retried, and a mail failure never blocks or changes the order. A new sample sends no email.

**Out of scope:** authoring product rules is MFG-04; creating/delivering designs is MFG-05; staff order operations are MFG-07; contract rendering/signature is MFG-09; Batch production is MFG-10. Only Sales Admin may start/dispatch samples, record sample delivery, or advance orders to InProduction/Shipped. The design fee and the sample fee are order lines inside the contract total; they are collected on their own only as the SERVICE_FEE of a cancellation (BR-009, BR-013).

**Batch boundary:** an eligible quote may offer "Order alone" or "Join a batch" (S31, MFG-10 Batch v5.1). Joining requires accepting the current Batch policy; a batch order signs its contract and pays its deposit only after the batch closes. The v4 merge discount is no longer offered.

**Full rules are built.** Receipt auto-confirmation, the overdue balance notice, cancellation from `Confirmed` and simulated refunds are implemented, so the MVP simplifications of BR-019 are retired. The Sales Admin action "confirm receipt on the Customer's behalf" is kept (BR-007).

## 2. Actors (mandatory)

| Actor | Role in this module | Where it comes from |
| --- | --- | --- |
| Customer | Places and reorders orders; reviews quote; asks Dony for a price above product capacity and orders at that price; approves received physical sample (and the digital design of older orders and sample revisions); cancels, requests cancellation or pays the cancellation fee; pays deposit, balance and service fee (simulated); confirms receipt | UC-C05/UC-C12 and confirmed business flow |
| Sales Admin | Oversees all Dony orders; prices quote requests; records sample preparation, dispatch and delivery; decides cancellation requests; confirms receipt of a paid cancellation fee; cancels orders (optionally charging the service fee); reconciles payments and records simulated refund outcomes | MFG-06/MFG-07 role boundary |
| Sales | Read-only access to the orders of assigned customers in the Sales Pipeline case page; no sample, dispatch, cancellation, InProduction or Shipped mutations. | MFG-07 boundary |
| Payment simulator | Settles a Pending attempt as Succeeded or Failed when the Customer (or Sales Admin reconciliation) chooses the outcome; contacts no provider | Classroom payment contract |
| System | Locks versions, calculates amounts, persists state, runs the 5-minute order timer (receipt auto-confirmation, sample-response and balance-overdue notices) and writes timeline events and in-app notifications | MFG-06 function contract |
| MFG-09 | Generates and signs a contract only after physical-sample approval | Contract boundary |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1 (Must): Create order (digital approval recorded at ordering)

1. Given a signed-in Customer, the order form can be opened from My orders ("New order"), from "Order this design again" on a past order, or from "Order your saved design" on a product page. When a design cannot be ordered again, My orders shows why: Available, Resave (the product changed), ContactDony or Discontinued.
2. Given the Customer has placed an order before, when the order form opens, then buyer type, buyer details, contact and delivery fields are prefilled from the latest order; the Customer may change them.
3. Given an owned orderable design, per-size quantities whose total is at least the product MOQ (10) and at most the product capacity, a buyer type, and valid buyer contact and address, when the Customer requests a quote, then the server returns an integer-VND breakdown (merchandise subtotal, shipping, tax 0, design fee, sample fee, total, deposit preview) valid for 30 minutes. Below MOQ returns 422 `MOQ_NOT_MET`.
3a. Given a total above the product capacity, when the Customer chooses "Request a quote", then a quote request (status Requested) is saved with the same form details and the Customer goes to "My quote requests"; an open request for the same design is reused, and a total within capacity returns 422 `QUOTE_NOT_NEEDED`. When a Sales Admin enters a total (100,000–9,999,999,999 VND) the request becomes Quoted for 7 days, then Expired. "Order at this price" turns the Dony price into a normal server quote (BR-024) and opens S33; a request that is not priced or has expired returns 409 `QUOTE_UNAVAILABLE`, an ordered one 409 `ALREADY_ORDERED`, and a design changed after pricing 409 `DESIGN_UNAVAILABLE`. A quote request opens a lead like a first order.
4. Given an Individual order above 99 garments, the form shows "Dony Sales will contact you to confirm this large individual order"; the order is not blocked.
5. Given a current quote, when submitted with an Idempotency-Key, then every logo the Customer uploaded is checked for print quality (BR-025), and one order is created with an `order_number` (BR-017) and immutable product, design, design-file, quantity, buyer, contact, address and price snapshots. The digital approval is recorded at once: the order starts at `DigitalDesignApproved`, or at `PendingContract` when the sample is skipped (an order below 50 garments without a requested sample). An expired or used quote returns 409 `QUOTE_UNAVAILABLE`.
6. Given the Customer's first order and no open lead, when the order is created, then a Lead In is created for that Customer (MFG-08); with an open lead the order joins it.
7. Given an order placed before 2026-12-22 that is still `AwaitingDigitalApproval`, when the Customer approves the exact design version, then the order becomes `DigitalDesignApproved`, or `PendingContract` when the sample was skipped.
8. If the design or price-driving rule changes before approval, the Customer must receive a replacement quote and review the new snapshot; the previous snapshot is never silently edited.

### US-2 (Must): Send and approve the physical sample

1. Given an order of 50 garments or more, the quote marks the sample Required and free. Below 50 the Customer may tick "Request a sample"; the quote then adds `sample_fee_vnd` = 2 × the product's 10–49 tier price + the order's material and print surcharges. Sample delivery is not part of the fee.
2. Given `DigitalDesignApproved`, when Sales Admin begins the sample, then a sample cycle becomes `InPreparation` and the order becomes `SampleInPreparation`; repeated commands replay the same result.
3. When the sample is dispatched, carrier, tracking number and the bound design version are required; the order becomes `SampleShipped`.
4. When Sales Admin records "sample delivered", the order shows "Answer by" = 23:59 (Asia/Ho_Chi_Minh) of the next working day. If the Customer has not answered by then, the order timer sends one `SampleResponseOverdue` notice to the Customer and Sales Admin; the order is not closed or cancelled automatically.
5. When the Customer approves the received sample, the order advances to `PendingContract`.
6. A Customer who is unhappy with the sample talks to Dony outside the website; the order page offers "Approve received sample", "Contact Dony" and the cancel request, and the server has no Customer revision command (BUG-61; owner answer C-42). After the delivery is recorded, Sales Admin can choose "Make a new sample" on the case page (S54) with what must change (10–1000 characters) and a confirmation. The current sample becomes `RevisionRequested` with that reason, the delivery record is cleared, and the order returns to `DigitalDesignApproved` with the next sample cycle, the same design and the same price: the system adds no fee for a new sample. The Customer gets one notice, "Dony will make a new sample, as agreed with the customer.", and the normal begin, dispatch and delivery steps follow. An order that was already in the earlier Customer revision cycle can still finish it: the Customer saves a revised design, accepts the replacement quote and the order moves to `DigitalDesignApproved`; approving before that returns 409 `REVISED_DESIGN_REQUIRED`.
7. A sample tied to an obsolete design/order version cannot be approved; stale requests return 409 `SAMPLE_NOT_CURRENT` without a partial transition.

### US-3 (Must): Sign contract and pay the deposit

1. MFG-09 may generate a contract only for a `PendingContract` order; when a sample was made it must be Approved and the contract binds the same design, sample and total. Individual orders use the Active Individual contract template, without legal-entity or tax fields (MFG-09).
2. Signing (consent, typed full name, password re-entry and a 10-minute one-time code, MFG-09) changes the order from `PendingContract` to `AwaitingDeposit`.
3. `deposit_due_vnd = floor(contract_total_vnd × deposit_percent / 100)`; the current classroom `deposit_percent` is 50.
4. A DEPOSIT attempt can be created only by the owner of a signed contract and an `AwaitingDeposit` order; otherwise 409 `PAYMENT_NOT_AVAILABLE`. One Pending attempt exists per order and purpose; if the amount changed, 409 `PAYMENT_AMOUNT_CHANGED`.
5. On the payment screen (S40), "Simulate success" settles the deposit once and changes the order to `Confirmed`; "Simulate failure" marks the attempt Failed, keeps `AwaitingDeposit` and allows a new attempt. Settling an attempt twice returns 409 `PAYMENT_ALREADY_SETTLED`.
6. A batch order (MFG-10) signs and pays the deposit only after its batch closes. From then on the order page (S35 batch box) and the contract (MFG-09) show the batch's official delivery date (owner answer C-11).

### US-4 (Must): Deliver, collect the balance and complete

1. After deposit settlement, MFG-07 owns `Confirmed → InProduction → Shipped` and requires production/shipping evidence.
2. Given a `Shipped` order with verified delivery evidence, when the Customer confirms receipt, then `received_at` is stored, `balance_due_at` = receipt + 7 calendar days and the order becomes `DeliveredAwaitingBalance` (or `Completed` when the balance is zero). Without delivery evidence the action returns 409 `RECEIPT_NOT_AVAILABLE`.
3. Given verified delivery evidence and no Customer confirmation, when 3 calendar days pass, then the order timer confirms receipt automatically with `received_at` = the expiry time. The order page shows "Auto-confirms receipt" with that time. Sales Admin may also confirm receipt on the Customer's behalf.
4. `balance_due_vnd = contract_total_vnd − accepted_deposit_vnd − accepted_order_credit_vnd`, never below zero.
5. A BALANCE attempt can be created only for a `DeliveredAwaitingBalance` order. "Simulate success" changes the order to `Completed` exactly once.
6. Given `balance_due_at` has passed with a positive balance, the order timer sends one Overdue notice to the Customer and Sales Admin and the order page says the balance is overdue with no late fee. The order stays `DeliveredAwaitingBalance` and payable.

### US-5 (Must): Cancel an order

Two Customer paths exist (owner decision 2026-12-22, C-10). **Pay-then-confirm** applies to an order from `AwaitingDigitalApproval` to `Confirmed` whose design came from a design-service request or that has a physical sample record (criteria 8–10). **Every other order keeps the approval flow** (criteria 1–5).

1. Given a normal order with no captured payment, no design or sample fee, and the order in `AwaitingDigitalApproval`, `DigitalDesignApproved`, or `PendingContract` with the sample skipped, when the Customer gives a reason (1–500 characters) and confirms, then the order is cancelled at once and nothing is charged.
2. Otherwise, for a normal order before `InProduction`, the Customer's cancellation creates a Pending cancellation request with the reason; the order does not move while the request is open. Only one request may be open (409 `CANCEL_REQUEST_OPEN`).
3. Sales Admin approves or rejects a Pending request. A rejection needs a note (1–500 characters) and the order continues.
4. Approval with a captured deposit cancels the order at once and refunds the deposit minus the fees owed (the refund is at least 1 VND). Approval without a captured payment and with fees owed creates a SERVICE_FEE payment due by the end of the next working day; the order is cancelled only when the Customer pays it. If it is not paid in time the request becomes Expired and the order continues. Approval with no fee cancels at once.
5. The Customer may withdraw a Pending or Approved request ("Keep my order"); an unpaid service-fee attempt is closed.
6. Sales Admin may cancel an order before `InProduction` with a reason; when the Customer did not answer a delivered sample, Sales Admin may tick "charge service fee", which creates the SERVICE_FEE payment for the Customer. Sales cannot cancel.
7. From `InProduction` onward cancellation returns 409 `CANCEL_NOT_ALLOWED`.
8. Given a pay-then-confirm order, when the Customer chooses "Cancel request", enters a reason and confirms in the dialog "Are you sure you want to cancel?", then the fee due is shown: the order's design fee plus its sample fee when a sample record exists (delivery not included). The client sends the fee it showed; if the server's fee differs, 409 `CANCELLATION_CONFLICT` ("The cancel request changed. Reload the page.").
9. Given a fee above 0, when the Customer chooses "Pay and send request", then the fee is recorded as paid (simulated) and the cancellation as Paid; the order page says "Fee paid. Waiting for Dony to confirm your cancellation." While it waits, the order cannot change status (`CANCELLATION_PENDING`). Active Sales Admins are notified ("Cancellation fee paid"). When a Sales Admin chooses "Confirm payment and cancel", the cancellation becomes Approved, the order is cancelled (contracts voided, batch left, refunds requested for captured payments in full) and the linked design request is cancelled; the Customer is notified ("Your cancel request was updated"). There is no reject or withdraw action for a Paid cancellation.
10. Given a fee of 0, when the Customer confirms, then the cancellation is Approved and the order is cancelled in the same transaction; Sales Admins are notified ("Customer cancelled").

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
  Ask[S30 above capacity: quote request] --> Priced[Sales Admin price, valid 7 days]
  Priced --> Quote
  Quote[S30, S31, S33 Server quote] --> Digital[Order placed: DigitalDesignApproved, approval recorded automatically]
  Digital -->|Sample skipped| Contract
  Digital --> Prepare[Sample InPreparation]
  Prepare --> Send[SampleShipped]
  Send --> SampleDecision{Customer approves received sample?}
  SampleDecision -->|Not satisfied| Talk[Customer and Dony agree the next step outside the website]
  Talk --> SampleDecision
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

The first sequence covers order creation (with the automatic digital approval) and physical-sample approval; section 4.3 continues with the two payment gates.

```mermaid
sequenceDiagram
  actor Customer
  actor Staff as Sales Admin
  participant UI as Order UI S33/S35/S37
  participant Order as Order Service
  participant DB as Order and Sample Store
  Customer->>UI: Submit current quote
  UI->>Order: quote version and idempotency key
  Order->>Order: Check print quality of the Customer's logos
  Order->>DB: Create order and snapshots, record automatic approval (DigitalDesignApproved, or PendingContract if no sample)
  Staff->>Order: Start and dispatch bound physical sample
  Order->>DB: InPreparation then SampleShipped with tracking
  Customer->>Order: Confirm receipt and approve, or talk to Dony outside the website
  alt Approved
    Order->>DB: Sample Approved, order PendingContract
  else Not satisfied
    Order->>Order: Stay SampleShipped, contract and payment blocked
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
  Payment->>DB: Settle once, success makes order Confirmed
  Note over DB: MFG-07 produces, ships and records receipt
  Customer->>UI: Pay BALANCE for DeliveredAwaitingBalance order
  UI->>Payment: order, purpose BALANCE, idempotency key
  Payment->>DB: Create/reuse exact Pending BALANCE attempt
  Customer->>UI: Simulate success or failure
  UI->>Payment: attempt, outcome
  Payment->>DB: Settle once, success makes order Completed
  Payment-->>UI: Authoritative receipt/state
```

## 5. Functional requirements (mandatory)

| FR ID | DBIZ2 Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-PAY-001 | Render the Customer's order form and current order workflow, including digital-design, physical-sample, contract, deposit, delivery and balance gates; offer order entry from My orders, "Order this design again" and "Order your saved design", show why a design cannot be reordered, and prefill buyer, contact and delivery fields from the latest order. | Customer | Must |
| FR-002 | F-PAY-002 | Recompute a 30-minute quote from authoritative product/design versions, quantities, buyer type, sample choice and address, with sample fee and deposit preview. A quote carries no merge discount; an eligible quote may continue to the MFG-10 batch choice (S31). Above the product capacity, save a quote request instead, let Sales Admin price it for 7 days and turn the accepted Dony price into a quote (BR-024). | Customer / Sales Admin | Must |
| FR-003 | F-PAY-003 | Check the print quality of the Customer's logos (BR-025), then atomically create one order with its own design files and buyer contact, recording the digital approval automatically (`DigitalDesignApproved`, or `PendingContract` when the sample is skipped); create a Lead In when the Customer has no open lead; and control idempotent physical-sample transitions (begin, dispatch, record delivery, approve; make a new sample, US-2.6) and the explicit digital approval of older orders, using immutable versioned evidence. | Customer / Sales Admin | Must |
| FR-004 | F-PAY-004 | Initiate one payable DEPOSIT, BALANCE or SERVICE_FEE attempt only when the matching order gate is satisfied, and settle it as Succeeded or Failed through the simulated outcome. | Customer | Must |
| FR-005 | F-PAY-005 | Settle each attempt once by purpose, let Sales Admin reconcile a Pending attempt with a note (S41/S42), request a refund for each captured payment of a cancelled order, and record each refund's simulated outcome. | Customer / Sales Admin / System | Must |
| FR-006 | F-PAY-006 | Show the owner authoritative workflow, payment, receipt, refund, cancellation-request and outstanding-balance state, the order's design files and the next action. | Customer | Must |
| FR-007 | F-PAY-007 (DBIZ3 extension) | Let the Customer cancel an order directly when nothing chargeable has happened, otherwise file one cancellation request; let Sales Admin approve or reject it; collect owed fees as SERVICE_FEE or retain them from the deposit refund (BR-013). For an order from a design-service request or with a sample record, let the Customer pay the fee and send the cancellation, and let Sales Admin confirm the payment, which cancels the order (pay-then-confirm, BR-013). | Customer / Sales Admin | Must |
| FR-008 | F-PAY-008 (DBIZ3 extension) | Run the order timer every 5 minutes: auto-confirm receipt 3 days after verified delivery evidence, send one sample-response overdue notice and one balance overdue notice, and expire unpaid approved cancellation requests. | System | Must |

### 5.1 Input / Output contract

| FR ID | Input field | Type | Required | Output field | Type | Notes / validation |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | session, product_id, design_id, optional order_id (reorder) | Session / UUID | Yes | S30/S35 workflow model, prefill values, reorder availability | ViewModel | Owned orderable design; Published Dony product base; no ready-made stock. Reorder availability: Available, Resave, ContactDony, Discontinued. |
| FR-002 | size quantities (total >= MOQ 10 and <= capacity), buyer_type (BusinessBuyer or Individual), buyer details, contact_phone, contact_email, signer_position (Business Buyer), citizen ID (Individual, 12 digits), recipient and delivery address, sample_requested (below 50), fabric/colour/print method/side choices and replaced files, current design/product versions | Integers / enum / strings / boolean / versions | Yes | quote, price breakdown (subtotal, shipping, tax, design fee, sample fee, total), deposit preview, expiry | Object | Reject below MOQ (422 `MOQ_NOT_MET`). Business Buyer requires legal name, tax ID and billing address; the tax ID is 10 digits, or 10 digits, a dash and 3 digits for a branch (the order form adds the dash to 13 digits typed together; spaces and dots are removed), otherwise "Use 10 digits, or 10 digits, a dash and 3 digits for a branch (e.g. 0101234567-001)." Individual uses the account full name and no tax ID. Print side is not an input: it comes from the design. Expires after 30 minutes; money is integer VND; stale rules require a replacement quote. Quote request (above capacity): the same fields plus Idempotency-Key; output quote_request_id. Order at a Dony price: quote_request_id; output quote_id (BR-024). |
| FR-003 | action, order_id/quote_id, design/sample/order expected versions, evidence, tracking, Idempotency-Key | Enum / UUIDs / versions / object / key | By action | order, sample, timeline and next gate | Object | Customer actions: create order (422 `LOW_RESOLUTION_LOGO` "A logo is too small for its print size. It needs to be at least {n} pixels wide. Edit the design to replace it."; 422 `LOGO_UNREADABLE`), approve-digital (orders still `AwaitingDigitalApproval`), confirm-sample. Sales Admin actions: begin-sample, dispatch-sample (carrier, tracking, optional BR-018 range), record-sample-delivered, remake-sample (reason 10–1000 characters, 422 `REASON_REQUIRED`; delivery must be recorded, 409 `SAMPLE_NOT_DELIVERED`; US-2.6). A new sample keeps the order, design and price. create order assigns `order_number` under BR-017. |
| FR-004 | order_id, purpose, Idempotency-Key; then payment_attempt_id and outcome | UUID / DEPOSIT, BALANCE or SERVICE_FEE / key / Succeeded or Failed | Yes | attempt_id, purpose, exact amount, status, mode Demo, order status | Object | DEPOSIT requires a signed contract and `AwaitingDeposit`; BALANCE requires `DeliveredAwaitingBalance`; SERVICE_FEE requires a Pending fee attempt on an approved cancellation request or a cancelled order. One Pending attempt per order/purpose. |
| FR-005 | attempt_id + outcome + note (reconcile), or order_id (request refunds), or refund_id + outcome + failure_reason (settle refund) | IDs / enum / text | Yes | payment/refund state and order transition | Object | Sales Admin only. Refund captured DEPOSIT/BALANCE only; a Failed refund needs a 1–500 character reason. Payment references are shown masked (`SIM••••••XXXX`). |
| FR-006 | order_id or attempt_id, session | UUID / session | Yes | workflow timeline, payment summary by purpose, receipt/refund state, cancellation request, design files | Object | Owner or authorized Dony staff; a foreign ID returns 404; citizen ID shown as last four digits. |
| FR-007 | order_id, action cancel / withdraw-cancellation, reason, expected_version; Sales Admin: request_id, decision approve/reject, note; cancel-order with reason and charge_service_fee | UUID / enum / text / version / boolean | By action | order status, cancellation request status, fee, refund requests | Object | Reason 1–500 characters. Errors: 409 `CANCEL_NOT_ALLOWED`, `CANCEL_REQUEST_OPEN`, `NO_OPEN_CANCEL_REQUEST`, `REQUEST_NOT_PENDING`, `VERSION_CONFLICT`; 422 `REASON_REQUIRED` for a rejection without note. Pay-then-confirm: Customer reads `order_id` (needs_approval, due_vnd, current) and sends `order_id`, reason and the shown `due_vnd`; output status Paid or Approved and fee_vnd; 409 `CANCELLATION_CONFLICT` when the fee or state changed. Sales Admin confirms with `cancellation_id` (Sales Admin only, 403 otherwise). |
| FR-008 | none (scheduled) | - | - | timeline events and notifications | Events | Events: receipt auto-confirmed, `SampleResponseOverdue`, balance Overdue, cancellation request Expired. Each notice is sent once per order. |

### 5.2 Business rules

| Rule ID | Rule | Why it exists |
| --- | --- | --- |
| BR-001 | Order progression is `DigitalDesignApproved → SampleInPreparation → SampleShipped → PendingContract → AwaitingDeposit → Confirmed → InProduction → Shipped → DeliveredAwaitingBalance → Completed`. A new order starts at `DigitalDesignApproved` because ordering the exact saved design records the digital approval (owner decision 2026-12-22); an order whose sample is Skipped starts at `PendingContract`. `AwaitingDigitalApproval` is used only by orders placed before 2026-12-22 and by a sample revision until its replacement quote is accepted; sample revision returns through a new design/quote cycle; `Cancelled` is reachable before `InProduction`. | Make every customer and production commitment explicit. |
| BR-002 | Digital approval (recorded automatically when the order is placed or a replacement sample quote is accepted, or explicitly for older orders) binds the exact design/product versions. A physical sample is Required and free from 50 garments for every buyer type; below 50 it is optional (Requested or Skipped). When a sample is made, its approval binds the exact sample and design versions and only then may a contract be generated. | Prevent production or payment against an unapproved design/sample. |
| BR-003 | Contract signature moves `PendingContract → AwaitingDeposit`; verified deposit moves `AwaitingDeposit → Confirmed`; verified balance moves `DeliveredAwaitingBalance → Completed`. The only completion exception is the authoritative zero-balance path in US-4 and the transition table; staff cannot manually perform a paid/completed transition. | Separate legal acknowledgement, deposit and final settlement. |
| BR-004 | Deposit uses the signed contract's versioned `deposit_percent` (current classroom value 50%). Balance is contract total less accepted deposit and accepted credits; the client never supplies either amount. | Prevent amount manipulation and rounding drift. |
| BR-005 | DEPOSIT, BALANCE and SERVICE_FEE use distinct attempts. One Pending attempt exists per order/purpose; the same Idempotency-Key and payload replays, a changed amount returns 409 `PAYMENT_AMOUNT_CHANGED`. | Prevent double collection and purpose confusion. |
| BR-006 | Only the server settles an attempt (the Customer's simulated outcome or Sales Admin reconciliation); an attempt is settled once. A deposit that succeeds on a Cancelled order is recorded and refunded without restoring the order. | Preserve financial truth. |
| BR-007 | Delivery evidence is either a carrier tracking event/status showing delivered, independently checked by Sales Admin, or a signed proof-of-delivery asset/reference recorded by Sales Admin with verified-delivered timestamp. Recording verified evidence does not itself change the order from `Shipped`; it starts a 3-calendar-day auto-confirmation timer and the Customer is notified. Customer confirmation before expiry immediately records `received_at` and advances to `DeliveredAwaitingBalance`; Sales Admin may also confirm on the Customer's behalf; otherwise the order timer does so at expiry. There is no dispute action, dispute state or timer pause. `Shipped` alone never enables BALANCE payment. | Separate delivery evidence, receipt and the balance-payment gate. |
| BR-008 | The accepted Complex design fee is allocated once to the first order from its delivered design lineage. It is included as a separate, non-discountable line in `contract_total_vnd`, deposit and balance proportions. While the fee-bearing order has not reached `InProduction`, another order from that design lineage is blocked with `409 DESIGN_FEE_ORDER_PENDING`; after `InProduction`, later orders from that lineage have fee 0. Cancellation releases the allocation only after every captured payment is refunded, and never when the design fee was charged as a service fee. | Prevent duplicate design-fee collection or bypass while preserving the S33 pending-order rule. |
| BR-009 | Active payment purposes are DEPOSIT, BALANCE and SERVICE_FEE. The design fee and sample fee are order lines inside the contract total; they are collected on their own only as SERVICE_FEE when the Customer stops the order (BR-013). A service fee is never refunded. Every service fee paid for an order, including the pay-then-confirm fee, is one Succeeded SERVICE_FEE payment and appears in S41, S42 and the payment totals (C-30). | Keep payment aligned with the agreed commercial flow. |
| BR-010 | Each committed lifecycle or financial transition appends an order timeline event and in-app notifications; notification failure never rolls back the transition. Staff see one grouped notification line per order (MFG-01). An event recorded automatically (the digital approval at ordering) is kept for reporting only: it sends no notification and is not listed in the Customer's Activity. | Provide traceability and reliable communication. |
| BR-011 | Retired 2026-12-22 — the v4 merge discount and flexible terms are replaced by MFG-10 Batch v5.1: an eligible quote offers "Order alone" or "Join a batch" (S31) under the accepted Batch policy; batch pricing and dates follow MFG-10. Orders already accepted under v4 keep their snapshot. | Keep price, calendar and commercial promise consistent. |
| BR-012 | `merchandise_subtotal_vnd` uses MFG-04's aggregate-quantity volume tier and per-garment option surcharges. `shipping_vnd` is one flat amount per order from MFG-12 System Configuration (30000 VND when not configured); `tax_vnd=0` for this classroom demo only (shown as "Demo tax") and is not a claim about statutory tax/VAT obligations. `design_fee_vnd` is the accepted MFG-05 fee under BR-008; `sample_fee_vnd` follows BR-015. `total_vnd = merchandise_subtotal_vnd - merge_discount_vnd + shipping_vnd + tax_vnd + design_fee_vnd + sample_fee_vnd`; new quotes have `merge_discount_vnd=0`. Each printed polo sleeve counts as a print side and adds the product's Front print-side surcharge. For a Dony-priced quote (BR-024) `merchandise_subtotal_vnd` = quoted total − shipping − design fee − sample fee. Persist each line as an immutable quote/order/contract snapshot. | Define each checkout amount. |
| BR-013 | **Cancellation and service fee.** The Customer cancels at once only when nothing chargeable happened: no captured payment, no design or sample fee, and the order in `AwaitingDigitalApproval`, `DigitalDesignApproved`, or `PendingContract` with the sample skipped. In every other case before `InProduction` the Customer files one cancellation request (Pending → Approved, Rejected, Withdrawn, Expired or Completed). Fees owed = design fee + paid-sample fee + the cost of a free sample already dispatched (1 garment at the 10–49 price plus the order's surcharges); sample delivery is never charged. On approval: with a captured deposit the order is cancelled and the fees are kept out of the refund (refund at least 1 VND); without a captured payment and with fees owed a SERVICE_FEE attempt is created and the order is cancelled when it is paid by the end of the next working day (Asia/Ho_Chi_Minh), otherwise the request expires and the order continues; with no fee the order is cancelled at once. Sales Admin may cancel by itself at no charge, or with "charge service fee" when the Customer did not answer a delivered sample. Every other captured payment is refunded in full. Cancellation is prohibited from `InProduction` onward. **Pay-then-confirm (owner decision 2026-12-22, C-10).** The rules above apply to normal orders. An order from `AwaitingDigitalApproval` to `Confirmed` whose design came from a design-service request, or that has a physical sample record, is cancelled this way instead: the fee is the order's design fee, plus its sample fee when a sample record exists, plus the cost of a free sample once it has been dispatched (1 garment at the 10–49 price plus the order's surcharges, C-31); delivery is never charged. With a fee, the Customer pays it (simulated) when sending the cancellation; the fee is recorded as a SERVICE_FEE payment (C-30), the order is held until a Sales Admin confirms the payment, and only then is it cancelled, every captured DEPOSIT payment refunded in full and the linked design request cancelled. A Paid cancellation can only be confirmed: Sales Admin cannot reject it or refund the fee and the Customer cannot withdraw it; the owner confirmed this is the intended rule (C-32). With no fee, the order is cancelled at once. A design request on its own (MFG-05) can be cancelled free only while no staff member is assigned and no design fee has been accepted; once the Customer has agreed to the design fee, free cancellation is no longer possible (BUG-44, C-06). | Charge only for work Dony has done and keep refunds deterministic. |
| BR-014 | `balance_due_at = received_at + 7 calendar days`; `received_at` is the Customer's (or Sales Admin's) receipt confirmation or the BR-007 auto-confirmation time. After the deadline with a positive balance the order is shown as overdue and one Overdue notice goes to the Customer and Sales Admin; no late fee, no auto-cancel, no completion. | Overdue is a payment substate, not cancellation or completion. |
| BR-015 | **Sample fee and revisions.** A requested sample below 50 garments costs `sample_fee_vnd` = 2 × the product's 10–49 tier price + the order's material and print surcharges, added to the order and contract total and paid with the deposit and balance; delivery of the sample is paid by the Customer outside the fee. A Customer who wants a changed sample agrees it with Dony outside the website; Sales Admin then makes a new sample (US-2.6). The new sample is a new cycle on the same order with the same design and price, without an extra fee and without a cap; the previous sample stays auditable. Orders already in the earlier Customer revision cycle keep its rule: the first revision is free and each later one adds one sample fee through the replacement quote. | Make revision and price-change behavior deterministic while preserving the agreed order. |
| BR-016 | Checkout uses the Published Dony catalog. Quotes read the shipping amount from MFG-12 configuration and fall back to 30000 VND, so a quote still works when nothing is configured. | Keep the quote runnable without extra configuration. |
| BR-017 | Each order receives a customer-visible `order_number` in the same transaction that creates it. Format: `SO-{YYYY}-{NNNN}`, where `YYYY` is the Asia/Ho_Chi_Minh year of `created_at` and `NNNN` is a per-year ascending sequence zero-padded to at least four digits (for example `SO-2026-0428`; `SO-2026-10000` after 9999). The number is globally unique, immutable, never reused (including after cancellation) and may contain gaps. An idempotent create replay returns the original number, and a sample-revision cycle keeps it. `order_number` is for display, exact-match search and correspondence only; routes, APIs and authorization always use `order_id`. | Give people a readable order reference without replacing the UUID authority. |
| BR-018 | When dispatching a physical sample, and when shipping goods under MFG-07, Sales Admin may record an optional informational `estimated_delivery_from`/`estimated_delivery_to` date range (Asia/Ho_Chi_Minh dates; `from` ≥ dispatch/shipment date; `to` ≥ `from`). It may be updated while that shipment is `SampleShipped` or `Shipped`, with expected version and audit. It never drives order status, the BR-007 receipt timer, the BR-014 balance deadline, analytics or any commercial commitment. Screens label it "Estimated by Dony" and omit it when absent; the system never computes or infers it. | Show carrier guidance without inventing a production or delivery lead-time rule. |
| BR-019 | Retired 2026-12-22 — the MVP simplifications are replaced by the built full rules: cancellation up to `Confirmed` (BR-013), simulated refunds (US-6), the receipt auto-confirmation timer (BR-007) and the overdue notice (BR-014). Sales Admin confirmation on the Customer's behalf remains under BR-007. | Record that the full rules are in force. |
| BR-020 | **Sample response timer.** When Sales Admin records the sample as delivered, the Customer should approve the sample, or tell Dony what is wrong, by 23:59 (Asia/Ho_Chi_Minh) of the next working day. After that the order timer sends one `SampleResponseOverdue` notice to the Customer and Sales Admin; it never closes the order. The Customer can still answer until the order is cancelled. The delivery notice says that if the Customer does not answer, Dony sends a reminder and may close the order (C-28). A new sample cycle clears the delivery record. | Give the Customer a clear deadline while leaving the decision to Sales Admin. |
| BR-021 | **Buyer type and contact.** Each order records buyer type (Business Buyer or Individual), prefilled from the latest order, without changing the profile. It keeps the buyer's `contact_phone` and `contact_email` apart from the recipient's name and phone; a Business Buyer order keeps `signer_position`; its tax ID is 10 digits, or 10 digits, a dash and 3 digits for a branch (for example 0101234567-001); an Individual order keeps a 12-digit citizen ID stored apart from the order and shown only as the last four digits. These details cannot be edited after ordering. Orders placed before 2026-12-18 have none of them. | Give the contract the correct party without exposing personal data. |
| BR-022 | **Order design files.** An order keeps its own design files (front image, back image, a left and a right sleeve image when a polo design prints on a sleeve, logos, technical drawing and other final files) and its fabric, colour, print method and printed sides, including polo sleeve prints (Left sleeve, Right sleeve). On the order form the Customer may change fabric, colour and print method; only print methods that fit the design's printed sides and the chosen fabric and colour are offered. The printed sides come from the design and are shown read-only; changing them, or a file, means editing the design. The order shows which choices the Customer changed. After ordering, a Sales Admin may replace a logo file on the order (MFG-07). Later changes in My designs never change a placed order. | Keep production bound to what was ordered. |
| BR-023 | **Order creates a lead.** A Customer's order or quote request without an open lead creates a Lead In for that Customer (MFG-08); an order from a design-service request joins that request's lead. | Every order is visible in the Sales Pipeline. |
| BR-024 | **Dony quote request (owner decisions 2026-12-21).** Above the product's maximum per order the form offers "Request a quote" instead of "Get quote". The request keeps the form details, product, design version and quantity; the Customer cannot write a price. Only a Sales Admin sets a total (100,000–9,999,999,999 VND), valid 7 days. Request status: Requested (no price), Quoted, Expired (after 7 days), Ordered (a quote from it was used). "Order at this price" creates a normal quote of the same design version, whose total is exactly the Dony total, with shipping, design fee and sample fee (BR-015) as usual and the rest as merchandise; it expires after 30 minutes or at the end of the Dony price, whichever is first. Such a quote skips the capacity limit and is never offered a batch or flexible terms. | Price large orders by hand without a second checkout. |
| BR-025 | **Logo print quality.** Before an order is created, each logo the Customer uploaded (front, back and sleeve prints) must reach at least 150 dpi at every size it is printed; otherwise 422 `LOW_RESOLUTION_LOGO` names the pixel width needed, and an unreadable file gives 422 `LOGO_UNREADABLE`. Dony's own artwork is not checked. Confirmed by the owner 2026-12-22 (C-37). | Stop orders that would print blurred. |

**Order transition reference (canonical for order status; payment-attempt status is separate):**

| From | To | Event / actor | Guard and effect |
|---|---|---|---|
| (new order) | `DigitalDesignApproved` | Place order / Customer | Current quote; logo print check (BR-025); the digital approval of the ordered design version is recorded automatically (event marked automatic, no notification). |
| (new order) | `PendingContract` | Place order / Customer | Sample Skipped (below 50 garments, not requested); automatic approval plus event `SampleSkipped`. |
| `AwaitingDigitalApproval` | `DigitalDesignApproved` | Accept replacement sample quote / Customer | Applies the revised design and records the digital approval automatically. |
| `AwaitingDigitalApproval` | `DigitalDesignApproved` | Approve digital design / Customer | Orders placed before 2026-12-22 only. Confirm exact current design and quote version; append approval evidence. |
| `AwaitingDigitalApproval` | `PendingContract` | Approve digital design / Customer | Orders placed before 2026-12-22 only; sample Skipped (below 50 garments, not requested); event `SampleSkipped`. |
| `DigitalDesignApproved` | `SampleInPreparation` | Start sample / Sales Admin | Verify current order and design; create bound sample cycle. |
| `SampleInPreparation` | `SampleShipped` | Dispatch sample / Sales Admin | Record carrier, tracking and dispatch timestamp for the bound sample; optional BR-018 estimated delivery range. Recording delivery later starts the BR-020 timer without changing status. |
| `SampleShipped` | `PendingContract` | Approve received sample / Customer | Confirm sample receipt and approval for the exact current sample/design. |
| `SampleShipped` | `DigitalDesignApproved` | Make a new sample / Sales Admin | Delivery recorded and a reason of 10–1000 characters required (US-2.6); mark the sample `RevisionRequested`; clear the delivery record; next sample cycle with the same design and price; retain prior evidence. |
| `PendingContract` | `AwaitingDeposit` | Acknowledge current contract / Customer | MFG-09 records required release-scope evidence against current contract and approved sample. |
| `AwaitingDeposit` | `Confirmed` | Deposit settles / Payment service | Simulated Succeeded outcome for the exact Pending DEPOSIT attempt. |
| `Confirmed` | `InProduction` | Explicit human start / Sales Admin | Revalidate readiness and versions. Batch orders start through MFG-10. The scheduler has no production-transition authority. |
| `InProduction` | `Shipped` | Ship goods / Sales Admin | Record carrier, tracking and shipment timestamp; optional BR-018 estimated delivery range. |
| `Shipped` | `DeliveredAwaitingBalance` | Confirm receipt / Customer | Requires verified delivery evidence; record receipt timestamp; zero balance goes to `Completed`. |
| `Shipped` | `DeliveredAwaitingBalance` | Confirm receipt on Customer's behalf / Sales Admin | Requires previously recorded verified delivery evidence; record `received_at`, acting staff ID and evidence reference; audited. |
| `Shipped` | `DeliveredAwaitingBalance` | Auto-confirm / order timer | Only after Sales Admin records verified delivery evidence and 3 calendar days elapse without Customer confirmation; record the expiry time as `received_at`. There is no dispute branch. |
| `DeliveredAwaitingBalance` | `Completed` | Balance settles / Payment service | Simulated Succeeded outcome for the exact Pending BALANCE attempt; zero balance completes without an attempt. |
| `AwaitingDigitalApproval`, `DigitalDesignApproved`, `PendingContract` (sample skipped) | `Cancelled` | Cancel / owning Customer | Normal orders, only when nothing chargeable happened (BR-013); reason 1–500 characters. |
| Any state from `AwaitingDigitalApproval` to `Confirmed` | `Cancelled` | Approve cancellation request / Sales Admin, or SERVICE_FEE paid / Customer | BR-013: approval with a captured deposit or with no fee cancels at once; otherwise the paid service fee completes the cancellation. Contracts are voided, the order leaves its batch, refunds are requested. |
| Any state from `AwaitingDigitalApproval` to `Confirmed` | `Cancelled` | Cancel / Sales Admin | Reason required; optional "charge service fee". Sales cannot cancel. |
| Any state from `AwaitingDigitalApproval` to `Confirmed` | `Cancelled` | Confirm paid cancellation / Sales Admin, or Customer cancel with no fee | Pay-then-confirm orders only (BR-013): design-service order or sample record. While a paid cancellation waits, no other status change commits. |

### Analytics evidence integration (MFG-11)

For MFG-11/F-DA-004, successful eligible S30 rendering supplies `checkout_started`; quote requests, stale quotes and validation failures do not create orders. When a validated journey reference exists, carry it through quote retries and committed order creation under MFG-11's attribution contract; missing or invalid analytics correlation is recorded as unknown and must not block a valid commercial operation or grant ownership. Payment/idempotency/quote rules remain authoritative.

Project committed digital/sample approval, cycle revision, accepted deposit/balance, receipt, completion and refund evidence with original event ID/time and bound versions. Keep sample-cycle identity for rework duration. Browser return, Pending/Failed attempts, repeated notifications and duplicate/late receipts are not additional conversions. Zero balance still emits authoritative completion without a payment attempt; receipt source distinguishes Customer confirmation from the scheduled auto-confirmation. Verified delivery proof starts the timer and is not itself receipt. Analytics consumes timeline/outbox evidence asynchronously; no metric/model request participates in settlement or changes the order lifecycle. See [MFG-11](spec-MFG-11.md#54-event-evidence-and-instrumentation).

## 6. Key entities (mandatory)

| Entity | Attributes (from Input/Output fields) | Relationships |
| --- | --- | --- |
| Quote | id, customer_id, originating_journey_id? (validated analytics correlation), buyer_type, buyer_organization_snapshot, design/product IDs and versions, quantities, address, quote_purpose (Initial or SampleRevision), revision_cycle?, merchandise subtotal, merge_discount_vnd (0 for new quotes), shipping, tax, design fee, sample_choice (Required/Requested/Skipped), sample_fee_vnd, total, deposit preview, expires_at (30 minutes), consumed_at, quote_request_id? | Server-computed, customer-owned and consumed once; buyer snapshot is never authorization or tenant scope. A quote with quote_request_id carries a Dony price (BR-024). |
| QuoteRequest | quote_request_id (shown to staff as `QR-` + 8 characters), customer_id, design_id, design_version_id, product_version_id, request_json (the form details), product_name, quantity, buyer_type, buyer_name, total_vnd?, priced_by?, priced_at?, valid_until? (priced_at + 7 days), created_at | Customer-owned; only a Sales Admin writes the price; status derived (Requested, Quoted, Expired, Ordered); creating one opens a lead (BR-023, BR-024). Owned by this module; MFG-08 only shows it and records the price (C-40). |
| QuoteRequestPrice | price_id, quote_request_id, total_vnd, priced_at, valid_until | Append-only history of every price sent for a quote request; shown on the case page (MFG-08). |
| BuyerOrganization snapshot | buyer_type (BusinessBuyer, Individual), legal_name, tax_id, billing_address, contact_phone, contact_email, signer_position? | New orders are Business Buyer or Individual (tax_id empty for Individual). Copied immutably to Quote, Order and Contract. Customer-provided commercial context, not login, role, tenant or authorization data. |
| Order | id, order_number, customer_id, originating_journey_id? (immutable validated analytics attribution), buyer_type, buyer_organization_snapshot, design/product/quote versions, status, price/address/quantity snapshots, approved_sample_id?, contract_id?, deposit_percent, contract_total_vnd, accepted_deposit_vnd, accepted_order_credit_vnd, balance_due_vnd, balance_due_at, sample_choice, sample_fee_vnd, design_fee_vnd, current_sample_cycle, sample_delivered_at?, sample_response_due_at?, received_at?, received_by_staff_id?, cancelled_at?, cancellation_reason?, cancelled_from_status?, version, timestamps | Made-to-order aggregate linked to required buyer snapshot, sample, contract, two payment purposes, fulfilment and optional merge batch. `order_number` follows BR-017. Optional BR-018 delivery estimates are recorded per shipment: on ProductionSample for the sample and with the MFG-07 goods-shipment fields for the order; there is no computed order-level estimate. |
| ProductionSample | id, order_id, design_id/version, status InPreparation/Shipped/Approved/RevisionRequested, carrier?, tracking_number?, sent_at?, estimated_delivery_from?, estimated_delivery_to?, received_at?, approved_at?, feedback?, evidence, version | One current version per sample cycle; contract must reference the Approved version. |
| PaymentTransaction | id, order_id, customer_id, purpose DEPOSIT/BALANCE/SERVICE_FEE, amount_vnd, currency VND, status Pending/Succeeded/Failed, mode Demo, settled_at?, reconciled_by_user_id?, reconciliation_note? | One Pending attempt per order/purpose; masked reference `SIM••••••XXXX`. |
| OrderRefund | refund_id, order_id, payment_attempt_id, amount_vnd, status Pending/Succeeded/Failed, failure_reason?, requested_by, settled_by, timestamps | One per captured DEPOSIT/BALANCE payment of a cancelled order; amount may be reduced by retained fees (never below 1 VND). |
| CancellationRequest | request_id, order_id, requested_by_user_id, reason, status Pending/Approved/Rejected/Withdrawn/Expired/Completed, fee_vnd, retained_from_deposit_vnd, pay_due_at?, decided_by_user_id?, decision_note?, timestamps | At most one Pending or Approved request per order (BR-013). Normal orders only. |
| Customer cancellation (pay-then-confirm) | cancellation_id, customer_id, order_id or design_request_id, reason, status (Paid, Approved; rows from the earlier flows may be Withdrawn or Rejected), fee_vnd, paid_at?, decided_at?, decided_by_user_id? | Shared with MFG-05 design-request cancellation. While Paid, the order or request cannot change status. For an order the paid fee is also one SERVICE_FEE PaymentTransaction (BR-009, C-30). A fee paid for a design request that has no order is recorded here only, because a payment transaction belongs to an order. |
| OrderDesignFiles | order_id, front_asset_id, back_asset_id, left_asset_id?, right_asset_id?, logo_asset_ids, drawing_asset_id?, extra_asset_ids, customer_changed | The order's own files and print choices (BR-022). |
| OrderBuyerId | order_id, citizen_id | Individual orders only; read by the owner and by Staff who may read the order; shown as last four digits (BR-021). |
| OrderTimelineEvent | event_id, order_id, prior_status, target_status, actor/event source, bound entity version/sample cycle where applicable, evidence reference, occurred_at | Append-only audit of business transitions. |

## 7. Screens involved

| Screen ID | Screen name | Priority | Screen Spec file |
| --- | --- | --- | --- |
| S30 | Create made-to-order order and quote; "Request a quote" above capacity | Must | `screens/S30-create-order.md` |
| S58 | My quote requests (`/quote-requests`): status, Dony price, "Order at this price" | Must | `screens/S58-quote-requests.md` |
| S31 | Batch choice: Order alone or Join a batch (MFG-10) | Should | `screens/S31-production-option.md` |
| S33 | Quote and order summary | Must | `screens/S33-order-summary.md` |
| S34 | My orders: cards with progress, next action, reorder | Must | `screens/S34-customer-orders.md` |
| S35 | Customer order detail: design/sample approval, contract signing, cancellation request, receipt and payment gates | Must | `screens/S35-customer-order-detail.md` |
| S36 | Staff order list: no page of its own, merged into the Sales Pipeline (S27/S28) List view (owner answer C-04) | Must | `screens/S36-staff-orders.md` |
| S37 | Dony order detail: no page of its own, merged into the Sales Pipeline case page, Order tab (S27/S28, S54; owner answer C-04): sample, cancellation decision and confirmation, refunds and fulfilment evidence | Must | `screens/S37-staff-order-detail.md` |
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
| SC-006 | Cancellation follows BR-013 in every case: free direct cancel, request rejected, approved with deposit (refund = captured − fees, at least 1 VND), approved without payment (SERVICE_FEE paid → Cancelled; unpaid after the deadline → Expired, order continues), withdrawn; pay-then-confirm with a fee (Paid, order held, Sales Admin confirms → Cancelled with full refunds) and without a fee (Cancelled at once). | Run each case and check order status, request status, payment attempts and refunds. |
| SC-008 | A new order never waits for a digital approval, and a quantity above capacity never gets an automatic price. | Place orders with and without a sample and above capacity; check the starting status and the quote request. |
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
| 3 | An order from a design-service request, or one with a sample started, cannot be cancelled by the Customer on the website (see `docs/build/spec-sync.md` C-10). | No | Group B | Resolved 2026-12-22 (owner answer C-10): pay-then-confirm, BR-013 and US-5 criteria 8–10. |
| 4 | The cancellation fee paid in the pay-then-confirm dialog is stored only on the cancellation, not as a SERVICE_FEE payment transaction, so it does not appear in S41/S42 or in payment totals. Should it? | No | Group B | Resolved 2026-12-22 (owner answer C-30): yes for orders; one SERVICE_FEE payment, earlier fees added by migration `20261222253000`. |
| 5 | Pay-then-confirm charges the design fee and a paid sample's fee but not the cost of a free sample already made, which the approval flow charges (BR-013). Intended? | No | Group B | Resolved 2026-12-22 (owner answer C-31): the cost of a free sample already sent is charged. |
| 6 | A Paid cancellation can only be confirmed: there is no reject, refund-of-fee or withdraw action, and the order is held until a Sales Admin confirms. | No | Group B | Resolved 2026-12-22 (owner answer C-32): yes, this is the intended rule; no change. |
| 7 | The in-app notice for a delivered sample still says the order closes automatically if the Customer does not answer, although no automatic closing exists (BR-020, owner answer C-12). | No | Group B | Resolved 2026-12-22 (owner answer C-28): the notice says Dony sends a reminder and may close the order. |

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
- [x] Business Buyer and Individual remain Customer contexts rather than tenants.
- [x] Cancellation, service fee and refund rules are explicit and testable.
