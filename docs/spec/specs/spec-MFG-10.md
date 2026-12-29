# Spec Document: Batch Production for Small Orders (Merge)

| Field | Value |
| --- | --- |
| Module ID | `MFG-10` |
| Module name | Order Optimization (Merge) — Batch |
| Spec version | v5.6 (owner decision 2026-12-29); v5.5 (owner answers 2026-12-22, C-29, C-42); v5.4 (spec sync 3 (code at `4a17a2ec`, 2026-12-22)) |
| Author (team member) | Group B |
| Date | 2026-12-20 |
| Status | Owner-agreed Group B policy (2026-12-17); classroom figures, not Dony-measured operating data |
| Approved by (Client role) | Owner decision in the 2026-12-16/17 design review; replaces v4.2 |
| DBIZ2 source | Function List MFG-10, `F-MER-001`–`F-MER-007`; UC-C06, UC-C17, UC-C18, UC-C16; screens S30, S31, S33, S35, S37, S13, S46 (S32 removed) |

---

## Summary (read this first)

Small orders are expensive because Dony cuts and sews each one separately. A **Batch** gathers several small orders with the **same garment model, fabric and fabric colour** into one shared cutting and sewing run. Each order keeps its own print or embroidery, applied separately after sewing.

- **Customer:** pays a price between the order-alone tier and the batch-target tier (the customer keeps 60% of the gap by default, BR-017) in exchange for waiting until the batch closes (at most 7 days).
- **Dony:** wins small orders it would otherwise lose, buys fabric by lot, sets up the line once per batch, and keeps at least a 30% margin on every tier (MFG-04).
- **Key rules:**
  - Joining a batch is a free registration. No contract is signed and no money is taken before the batch closes.
  - After the batch closes, Dony makes the contract and the customer signs it and pays the 50% deposit within 1 working day of the later of the close and the contract. The official delivery date is computed at close, shown on the order page and printed in the contract.
  - Dony buys fabric only after counting the signed orders.
  - A batch never waits for anyone's sample.
  - A batch needs at least 3 orders (default) as well as enough garments (BR-016).
  - Sales Admin may add an already-paid order of the same garment, fabric and colour to a batch's run ("Extra orders"); that customer's price and due date do not change, and a closed batch never gains a sewing day (BR-018, BR-019).
  - Sales Admin edits batch sizes, minimums, windows, holidays, capacity and the Dony cost estimates in **Production planning → Settings**; no code change is needed.

v5.1 (2026-12-20) adds the minimum order count (BR-016), the customer price share (BR-017), editable settings and the full economics formula with a coordination cost (§5.4). v5.0 replaces the v4.2 flexible-order model entirely: the 5% / 250,000 VND incentive, the 7 + 8–14 working-day calendar, S32 production terms and human-approved merge recommendations are retired. S31 (`/orders/merge`) is reused as the "Order alone or join a batch" step. Orders created under v4.2 keep their stored terms.

v5.6 (owner decision 2026-12-29): the minimum stays 3 orders and there is no cap at the price tier; a batch that closes at a larger batch size gives everyone that lower price (BR-010); estimates count the day after T on which a batch closes; joining, moving and extending respect the room and dates already taken, including added orders (BR-005, BR-006, BR-021); a short batch that fills up later closes by itself; confirming waits for missing contracts (BR-009); cancelling a batch withdraws unpaid contracts; finished and empty batches close by themselves. Batch policy `batch-2026-12-29.1`.

v5.5 (owner answers 2026-12-22, C-29, C-42): the official delivery date also counts orders added to the run, and a signed contract keeps its date; Batch policy `batch-2026-12-22.2` says "contact Dony" instead of "ask for a revision".

v5.4 (spec sync 3 (code at `4a17a2ec`, 2026-12-22)): Batch policy `batch-2026-12-22.1` drops the sample-registration (T − 5 / T − 6) and sample-revision (T − 1) deadlines, which the system never checked.

v5.3 (2026-12-22, Claude (spec sync 2, for Long)) syncs the website: Sales Admin can add paid orders to a batch's run (US-5, FR-009, BR-018–BR-020); the official delivery date after close (US-3.3, §5.3); in-app notices for Shortfall and Cancelled batches (US-4); Batch policy `batch-2026-12-22` with the new sample no-answer wording (US-2.4); the S46 board and batch page; S32 removed (`/orders/merge/terms` redirects to `/orders`).

## 1. Purpose and scope (mandatory)

MFG-10 owns batches: their eligibility, lifecycle, progress, closing rules and membership, and the batch economics shown to Staff. MFG-06 owns quotes, orders, samples, contracts, deposits, balances and refunds. MFG-07 owns fulfilment transitions after production starts. MFG-09 renders contracts. MFG-04 owns price tiers, unit cost and the 30% margin guard.

The commercial principle is **a better quantity tier in exchange for waiting for others**. Batch price is the normal MFG-04 tier price of the batch target, never a separate discount.

## 2. Actors (mandatory)

| Actor | Role |
| --- | --- |
| Customer (Business Buyer or Individual) | Chooses order alone or a batch, accepts the Batch policy, registers, approves the sample if required, signs and pays after close, switches to order alone when a batch falls short or is cancelled |
| Sales Admin | Enables batch per product (product editor, Production tab), edits batch settings, confirms each closed batch can run, extends a batch once or cancels it, adds paid orders to a batch's run or removes them, handles exceptions in Production Planning (`/admin/production-planning`) |
| Sales (assigned) | Contacts affected customers; no batch notice is sent to Sales yet |
| System | Opens, counts, closes and rolls over batches when a batch page or option list is read, computes dates, notifies member Customers when a batch becomes Shortfall or Cancelled, when their price goes down and when no later batch fits their date; tells Sales Admin when a batch closes and needs contracts; never starts production |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1: Choose order alone or join a batch

1. Given a quote of 10–299 garments on a batch-enabled product with a capacity profile, when the Customer continues from S30 to S31 (`/orders/merge?design_id=&quote_id=`), then the system shows **Order alone** (own quantity tier, estimated delivery), **Start a new batch** (each eligible target) and **Join an opening batch** (every open batch with the same batch key, nearest closing date first). One required **Needed by** date applies to all three: at least 8 days ahead, or 12 when a sample is made first; open batches that cannot deliver by it are hidden.
2. Each listed batch shows the batch price, the order-alone price, progress as "Ready / Waiting for sample / Target", the closing date T and an **estimated** delivery date.
3. Given no fitting open batch, the system offers **Start a new batch** with any target the order may join, its price, T and estimated date.
4. Given a needed-by date before the earliest allowed date, no choice can be completed ("The earliest date you can choose is {date}."). Given a date no open batch can deliver by, the list is empty ("No batch matches these dates.").
5. Given the Customer chooses a batch, joining requires ticking "I have read and agree to the Batch policy" (current version `batch-2026-12-29.1`); otherwise 422 `POLICY_NOT_ACCEPTED`. A batch that is no longer available returns 409 `BATCH_UNAVAILABLE`.

### US-2: Register and prepare the sample

1. Registration is free; it reserves a place and adds the order to the batch progress.
2. If the order requires or requests a sample (MFG-06 sample rules), Dony makes and ships it while the batch is open. The order counts as **Ready** only after the sample is approved; an order without a sample is Ready on registration.
3. There is no separate deadline for registering with a sample or for changing one; a batch never waits for a sample (Batch policy).
4. **Given** a delivered sample, **when** 23:59 of the next working day passes without an answer, **then** the order timer sends exactly one overdue warning to the Customer and Sales Admin and the order keeps its status; it never closes automatically. Sales Admin may then close the order, and the sample fee is kept (MFG-06 BR-020). A changed sample is agreed with Dony outside the website (MFG-06 US-2.6). The Batch policy says the same: approve the sample, or contact Dony if it is not right (C-42); it no longer mentions a 30-day sample validity.
5. There is no deadline for making a new sample. A registration still Reserved when the batch closes moves to the next batch that fits it (US-3.2).

### US-3: Close the batch, sign and run

1. The batch closes early when **Ready** quantity reaches the target and at least the minimum number of orders (default 3) are Ready, or on the day after T. If its Ready garments have reached a larger batch size, every Ready order gets that size's price at the same moment, before any contract exists (BR-010), and its Customer is told "Your batch price went down".
2. At close, each order still waiting for a sample moves to the next open batch with the same key and target that has room and delivers by its needed-by date, or to a new one opened under the current settings. If none can deliver in time, the order stays outside the run, the Customer gets one notice ("No later batch fits your date") and may order alone or cancel.
3. Sales Admin is notified to make the contracts. Until the contract exists the order page says Dony is preparing it; then each Ready order has 1 working day to sign it and pay the 50% deposit, counted from the later of the close and the contract date; the order page says "Sign the contract and pay the deposit by {date} to keep your place." Sales Admin can generate the contract only after close and only for a Ready registration (409 `BATCH_NOT_CLOSED` otherwise). The contract carries the batch price and, under "Batch production terms", the official delivery date (§5.3). Once the batch is closed (Signing, Confirmed or Completed) and the registration is Ready or Signed, the order page batch panel also shows "Official delivery date: {date}".
4. After the signing window, the system counts signed garments and signed orders. At or above the floor and the minimum order count, Sales Admin can choose Confirm (otherwise 409 `BATCH_NOT_CONFIRMABLE`). While an unsigned order that was ready for a contract by the signing deadline has none, Confirm is refused and names the orders (409 `CONTRACTS_MISSING`); unsigned registrations then become Expired and their orders are cancelled, and Dony buys fabric. A batch order cannot start production before its batch is Confirmed (409 `BATCH_NOT_CONFIRMED`).
5. Production cuts and sews the batch together; print and embroidery, QC, packing and delivery are per order. Balance is collected after receipt as in MFG-06.

### US-4: Shortfalls

1. At T with Ready quantity below the floor, or fewer Ready orders than the minimum, the batch becomes Shortfall and each member's order page shows "The batch reached only {ready} of {target} garments on its closing date. You can wait while Dony extends it once, or order alone now." Waiting needs no action; Sales Admin may extend the batch once, only if every member's needed-by date and every added order's due date still fit. A short batch that reaches the floor and the minimum orders later (for example when a sample is approved) closes for signing by itself while its members still receive in time. A batch that is short again after its extension sends the notice again and can only be cancelled or fill up. **Order alone instead** shows the new merchandise price and the difference, then leaves the batch. No money is at stake yet. When the batch becomes Shortfall, each member Customer (registration Reserved, Ready or Signed) receives one in-app notification "Your batch is short" ("The batch did not reach its quantity. Open your order to wait or to order alone."); it opens the order, or the order list when the Customer has several orders in the batch. Sales is not notified.
2. After the signing window, if signed garments are below the floor or signed orders are fewer than the minimum, the batch cannot be confirmed; Sales Admin cancels it by hand. Members of a cancelled batch receive one in-app notification "Your batch was cancelled" ("Open your order to order alone or to cancel it."), routed the same way, and the order page says "This batch was cancelled. Order alone to keep your order, or cancel it." Cancelling withdraws every contract whose deposit is not paid: the contract is Voided, a pending deposit attempt is closed, and the order returns to the step before the contract, so its Customer can order alone. Nobody can sign or pay for a cancelled batch (409 `BATCH_NOT_SIGNING`). Orders whose deposit is paid keep their contract; Sales Admin handles their refund. Cancellation follows MFG-06 BR-013. Not built yet: automatic post-signing shortfall handling and paying the tier difference after signing.
3. A Customer who registers and then does not sign twice within 30 days cannot join batches for the next 30 days (409 `BATCH_JOIN_BLOCKED`).

### US-5: Sales Admin adds a paid order to a batch's run

Owner decision 2026-12-22 ("silent merge"). Staff only; the Customer does not join the batch.

1. On the batch page (S46, tab "Extra orders"), the system lists paid orders that could be sewn in this batch's run: order status Confirmed (deposit paid, production not started), same product, fabric and colour, and not in a batch registration, another run, an active v4 production batch or an approved or started individual production plan.
2. An order is offered under "Can be added" only if it fits (BR-018). Sales Admin chooses **Add to this run**; the system re-checks the fit under a lock on the batch (409 `ORDER_DOES_NOT_FIT`; 409 `ORDER_ALREADY_ADDED` when the order is already in a run).
3. The added order keeps its own price, contract and due date. The Customer is not told and no order event is recorded. It does not count toward the target, floor or minimum orders, but takes room under the maximum and sewing time in the run (BR-019).
4. The added order cannot start production until the batch is Confirmed (409 `BATCH_NOT_CONFIRMED`, BR-020). In the Sales Pipeline its merge badge reads "Merging", then "Merged" once the batch is Confirmed or Completed.
5. Sales Admin may **Remove** an added order while its status is still Confirmed (409 `ORDER_NOT_REMOVABLE` otherwise). Cancelling the batch removes every added order from the run; they continue as orders alone.

### Edge cases

| Case | Behaviour |
| --- | --- |
| A late registrant's quantity would reach the target while waiting for a sample | Not counted; the batch does not close early on it |
| Customer dislikes the sample for any reason | Cancels the order under MFG-06 BR-013 and leaves the batch |
| Order would push the batch above its maximum | Never split; goes to the next batch with the same key or a new one |
| Batch exceeds its target but no larger batch size (e.g. Batch 50 closes at 98) | Prices do not change |
| Batch closes at a larger batch size (e.g. Batch 50 closes at 120) | Every member gets the Batch 100 price; later drop-outs do not raise it again |
| Two orders ask for the last places at the same moment | The second one gets 409 `BATCH_UNAVAILABLE` |
| Every added order or member has left a batch that is short, signing or past T | The batch is Cancelled silently and its added orders continue alone |
| Needed-by date too early for any batch | Only Order alone |
| Customer wants another quantity after signing | Treated as cancel and re-order under MFG-06 rules; the new quantity must fit the batch's accepted range |
| Fabric or line unavailable when the batch closes | Sales Admin does not confirm and may cancel the batch; members follow US-4.2 |
| Batch reaches T with no registration | Closes silently (status Cancelled, no notice) |
| Different decoration methods inside one batch | Allowed; decoration is per order |
| Product often fails to fill | Sales Admin disables batch for that product (S46 report) |

## 4. Flows (mandatory)

### 4.1 Usage flow

1. Final design approved → S30 quote → S31 choose **Join a batch** and accept the Batch policy.
2. Register (free) → order is Reserved in the batch.
3. Sample if required → approved → order is Ready.
4. Batch closes (Ready ≥ target, or T).
5. Sign contract + 50% deposit within 1 working day.
6. Count signed garments → Sales Admin confirms → buy fabric → cut and sew together → decorate per order → deliver → balance after receipt.

### 4.2 Sequence for the main flow

```mermaid
sequenceDiagram
  actor C as Customer
  participant S as System
  actor A as Sales Admin
  C->>S: Create order, choose batch, register (free)
  S-->>C: Reserved; progress Ready/Waiting/Target, T, estimated date
  opt Sample required or requested
    S->>A: Make and ship sample
    C->>S: Approve within 1 working day of receipt
  end
  S->>S: Ready >= target or T reached -> close
  S-->>C: Sign contract + 50% deposit within 1 working day
  C->>S: Sign and pay
  S->>A: Signed garments >= floor -> confirm run
  A->>S: Confirm (fabric and line available)
  S-->>C: In production
```

### 4.3 State machine: Batch

```mermaid
stateDiagram-v2
  [*] --> Open: first customer joins
  Open --> Signing: (Ready >= target, or closing date T passed with Ready >= floor) and Ready orders >= minimum
  Open --> Shortfall: T passed with Ready < floor (70% of target) or Ready orders < minimum
  Shortfall --> Open: Sales Admin extends (once)
  Shortfall --> Signing: Ready reaches the floor and the minimum orders later, members still in time
  Open --> Cancelled: Sales Admin cancels
  Shortfall --> Cancelled: Sales Admin cancels
  Signing --> Cancelled: Sales Admin cancels
  Signing --> Confirmed: signing window over, signed garments >= floor and signed orders >= minimum (Sales Admin confirms)
  Confirmed --> Completed: every member and added order has shipped
  Cancelled --> [*]
  Completed --> [*]
```

- Signing window = 1 working day after the batch closes, or after the contract is made when that is later (BR-009). Customers in a Shortfall or Cancelled batch may switch to **order alone** before signing (US-4).
- Not automated yet: a Signing batch whose signed garments stay below the floor is cancelled by Sales Admin by hand.
- Closing, shortfall and roll-over run when a batch page, batch panel or option list is read; there is no separate scheduler.

### 4.4 State machine: Order registration in a batch

```mermaid
stateDiagram-v2
  [*] --> Reserved: registered, sample required or requested
  [*] --> Ready: registered, no sample needed
  Reserved --> Ready: sample approved
  Reserved --> Reserved: batch closes first, moved to the next batch with the same key that fits (or the Customer decides)
  Ready --> Signed: batch confirmed and order signed
  Ready --> Expired: batch confirmed but order not signed (order cancelled)
  Reserved --> Left: order cancelled or customer orders alone
  Ready --> Left: order cancelled or customer orders alone
  Signed --> Left: order cancelled
  Signed --> [*]
  Expired --> [*]
  Left --> [*]
```

- Only **Ready** garments count toward the target and floor (BR-008); Reserved garments are shown as "waiting for sample".
- Two Expired registrations within 30 days block the Customer from joining batches for 30 days (BR-013).

## 5. Functional requirements (mandatory)

| FR | Requirement |
| --- | --- |
| FR-001 | Compute eligibility and batch options server-side from quantity, product settings, capacity profile, needed-by date and open batches; offer a new batch per eligible target even when one with the same target is open; refuse a needed-by date earlier than 8 days ahead (12 with a sample); require acceptance of the current Batch policy to join |
| FR-002 | Create, list and close batches; keep one active registration per order |
| FR-003 | Track progress as Reserved, Ready and Signed quantities |
| FR-004 | Close early on Ready ≥ target; close at T otherwise; move waiting-for-sample orders to the next batch that fits them; lower the price when a larger batch size is reached |
| FR-005 | Open a 1-working-day signing window at close and count signed garments when it ends |
| FR-006 | Show the shortfall or cancelled state on the order page, send each member Customer one in-app notice when a batch becomes Shortfall or Cancelled, and let the Customer switch to order alone before a contract exists (US-4) |
| FR-007 | Let Sales Admin confirm, extend once or cancel a batch, with audit |
| FR-008 | Show per-batch estimated economics from Staff-entered parameters, on each batch page and as a total for the programme |
| FR-009 | Let Sales Admin add a paid order that fits to a batch's run, and remove it before its production starts, without changing the order's price, contract or due date (US-5) |

### 5.1 Input / Output contract

| Operation | Input | Output |
| --- | --- | --- |
| Batch options | product version, design version, size quantities, needed-by date | order-alone price; list of {batch_id or new, target, price, ready, waiting, T, estimated delivery} |
| Register | order_id, batch_id or new target, expected version | registration, progress |
| Close | batch_id (system or Sales Admin) | closed batch, signing deadline, rolled orders |
| Confirm run | batch_id, expected version | confirmed batch, production start allowed |
| Join a batch | quote_id, target, batch_id or new, needed_by, policy_version | batch quote and registration |
| Order alone | order_id, action `order-alone` | price difference, order left the batch |
| Batch actions (S46) | batch_id, action confirm / extend / cancel / add-order / remove-order, order_id for add-order and remove-order | updated batch, or {batch_id, order_id}; errors `BATCH_NOT_CONFIRMABLE`, `CONTRACTS_MISSING`, `BATCH_NOT_EXTENDABLE`, `BATCH_NOT_CANCELLABLE`, `ORDER_DOES_NOT_FIT`, `ORDER_ALREADY_ADDED`, `ORDER_NOT_REMOVABLE`, 422 `INVALID_ACTION` |
| Batch list (S46) | none (Sales Admin) | batches with progress, members (with order status), per-batch value, added orders and orders that can be added; programme value total |

### 5.2 Business rules

| BR | Rule |
| --- | --- |
| BR-001 | Batch key = garment model (product) + fabric (material profile) + fabric colour |
| BR-002 | Eligible orders: 10–299 garments, batch enabled on the product, an active capacity profile, latest delivery date ≤ needed-by date. Business Buyers and Individuals are both eligible |
| BR-003 | Targets: Batch 50 accepts 10–49 garments at the 50–99 tier; Batch 100 accepts 10–99 at the 100–299 tier; Batch 300 accepts 10–299 at the 300–499 tier. An order may join only a target above its own quantity |
| BR-004 | Floor = 70% of target (35 / 70 / 210). Targets and the floor percentage are Staff-editable settings (targets 11–300 garments) |
| BR-005 | Maximum = garments the profile sews in 5 working days; orders are never split. Members, waiting orders and added orders all count, and the room is checked again under a lock when an order joins. The maximum and the dates are the only limits: there is no cap at the price tier. Products whose maximum is below 300 do not offer Batch 300 |
| BR-006 | Closing date T ≤ 7 calendar days after opening and early enough that a batch closing on the day after T still delivers by the opener's needed-by date. A later order may join only if the batch still delivers by its own date and does not make an earlier member or added order late |
| BR-007 | No contract, deposit or payment before close. Registration is free |
| BR-008 | Early close counts only Ready orders (no sample needed, or sample approved) |
| BR-009 | Signing window: 1 working day after close, or after the contract is made when that is later. A run is not confirmed while Dony still owes a member the contract. Dony buys fabric only after counting signed garments |
| BR-010 | The batch price shown at registration (BR-017) never goes up. The prices of the larger batch sizes are saved with it. If the Ready garments reach a larger batch size when the batch closes, every Ready order gets the price of the largest size reached; waiting and added orders do not count toward it. The price is fixed from then on, even if members leave. Registrations made before v5.6 have no saved prices and keep theirs |
| BR-011 | A batch is extended at most once and never for a sample |
| BR-012 | Shortfall and fallback options follow US-4; a cancelled order is refunded under MFG-06 BR-013 |
| BR-013 | Two unsigned registrations within 30 days block batch joining for 30 days |
| BR-014 | A batch never waits for a sample: a registration still Reserved at close moves to the next open batch with the same key and target that fits it (BR-021), otherwise its Customer chooses (US-3.2); sample timing follows MFG-06 |
| BR-015 | After confirmation, cancellation follows the normal MFG-06 rules (BR-013: allowed before production, refund minus fees owed) |
| BR-016 | Minimum orders per batch = 3 (Staff-editable). A batch closes early, closes at T or is confirmed only with at least this many Ready (respectively signed) orders; otherwise it is a Shortfall |
| BR-017 | Batch price per garment = order-alone tier price + customer share × (batch-target tier price − order-alone tier price). Customer share = 60% by default (Staff-editable, 0–100%); the result is rounded to whole VND |
| BR-018 | A paid order fits a batch's run (US-5) when the batch is Open, Signing or Confirmed; the batch key matches; run garments + the order's garments ≤ maximum; the run delivery date (§5.3, from the later of the close date and today, with the run's garments including the order) is no later than the order's due date (deposit date + 7 calendar days) and no later than the earliest member needed-by date or other added order's due date; and, if the batch has already closed, the order adds no sewing day to the run (members' official dates are fixed) |
| BR-019 | Added orders keep their own price, contract and due date, give the Customer no batch discount and are not batch revenue. They never count toward the target, floor or minimum orders; they count toward the maximum and the run's garments |
| BR-020 | An added order starts production only after its batch is Confirmed; it can be removed only before its production starts; cancelling the batch removes all added orders |
| BR-021 | An order is moved to another batch only when that batch has room and delivers by the order's needed-by date without making others late; a new batch follows the open days saved in Settings |

### 5.3 Dates and capacity

- Sewing days = ceil(batch garments ÷ daily capacity); finishing days per profile (+1 for embroidery).
- Estimated delivery (shown before close) = (T + 1 day) + 1 signing day + sewing days + finishing days. A batch that waits for T closes on the day after it, so the official date is never later than this estimate when pages are read daily.
- Official delivery is computed the same way from the actual close date and the batch's Ready garments plus the garments of paid orders added to the run ("Extra orders", US-5; C-29). A signed contract keeps the date printed in it, even if the run changes later. The date exists once the batch is Signing, Confirmed or Completed, is shown on the order page (S35) for Ready and Signed registrations and is printed in the contract under "Batch production terms" (S38).
- Default capacity profiles (classroom figures, Staff-editable):

| Garment type | Garments per working day | Finishing working days | Maximum batch |
| --- | --- | --- | --- |
| T-shirt | 200 | 1 | 600 |
| Polo | 120 | 1 | 600 |
| Shirt / uniform | 80 | 2 | 400 |
| Jacket / hoodie | 50 | 2 | 250 (Batch 50 and 100 only) |
| Cap | 150 | 1 | 600 |

### 5.4 Economics shown to Staff

All figures are estimates from Staff-entered parameters (setup cost per run, cutting cost per run, coordination cost per batch, fabric lot saving %, unit cost) and are labelled "estimate from saved parameters". They are edited in Production planning → Settings (screen S49 is merged there). The same formula gives each batch's value on its batch page and, summed over Open, Signing and Confirmed batches, the Overview total.

- Customer saving = (order-alone tier price − batch price) × garments.
- Fabric lot saving = fabric lot saving % × unit cost × garments in the batch.
- Dony saving = (orders − 1) × (setup + cutting) + fabric lot saving − coordination cost (once per batch with two or more orders). Orders and garments here include orders added to the run (US-5); revenue and customer saving count members only.
- Net = Dony saving − total customer saving. The console shows Dony saving and customer saving as two separate figures beside revenue in batches.

Illustration with the default parameters (setup 780,000, cutting 250,000, coordination 90,000, fabric 3% of 40,000 per garment): 4 customers, 60 polos → 3 × 1,030,000 + 72,000 − 90,000 = 3,072,000 Dony saving; customer saving 216,000 (60% of a 360,000 tier gap) → net ≈ **+2,856,000 VND**. The defaults are estimates: setup is about 2–4 hours of changeover for an 8–10 person line, and must be replaced by Dony-measured values.

### Analytics evidence integration (MFG-11)

MFG-11 may report batch fill rate, early-close rate, shortfall rate, signing conversion, customer saving and estimated net per product.

## 6. Key entities (mandatory)

| Entity | Attributes | Relationships |
| --- | --- | --- |
| Batch | id, product_id, material_profile_id, fabric colour, target (50/100/300), floor, maximum, status (Open, Shortfall, Signing, Confirmed, Completed, Cancelled), opened_at, closes_on (T), extended, closed_at, signing_deadline, confirmed_by/at, version | Reuses the production batch table; one capacity profile |
| BatchRegistration | batch_id, order_id, customer_id, quantity, needed_by, state (Reserved, Ready, Signed, Expired, Left), batch_subtotal_vnd, alone_subtotal_vnd, reached_prices (subtotals of the larger batch sizes), price_target (size whose price was given), registered_at, ready_at | One active registration per order; a roll-over changes batch_id |
| Order alone switch | order event `BatchLeftOrderAlone` with price_difference_vnd | Raises the order's merchandise subtotal and total |
| BatchShipTogether (`batch_ship_together`) | batch_id, order_id, added_by_user_id, added_at, removed_at | An order added to a run (US-5); at most one active row per order; Sales Admin writes, Sales and Sales Admin read, Customers never read it |
| BatchJoinBlock | derived: two Expired registrations of the customer in the last 30 days | From BR-013 |
| ProductionCapacityProfile | production type, material, daily capacity, finishing days | Shared with MFG-04/S19 |
| BatchSettings | targets, floor %, open days, extension, signing window, sample-response window, longest sewing run, minimum orders, customer share %, setup cost, cutting cost, coordination cost, fabric lot saving %, version | Staff-entered singleton (Production planning → Settings); holidays are a separate list |

## 7. Screens involved

| Screen | Behaviour |
| --- | --- |
| S18 / S19 | Enable batch per product; unit cost; capacity profiles |
| S30 | Quote; continues to S31 for batch-eligible quotes |
| S31 | `/orders/merge`: Order alone vs Join a batch, needed-by date, progress, estimated date, Batch policy acceptance |
| S32 | Removed: retired by v5.0, and since 2026-12-22 `/orders/merge/terms` redirects to `/orders` (C-02) |
| S33 / S38 / S40 | Contract and 50% deposit after close |
| S35 / S37 | Batch status, signing deadline, official delivery date after close and the order-alone switch on the order page; batch facts on the case page |
| S13 | In-app notices "Your batch is short", "Your batch was cancelled", "Your batch price went down" and "No later batch fits your date"; for Sales Admin "A batch closed: make its contracts" |
| S27 / S54 | Sales Pipeline merge badge: "Merging" while a registered or added order waits, "Merged" once its batch has closed for signing (registration) or is Confirmed (added order) |
| S46 | `/admin/production-planning` (menu "Production Planning"): batch board and list, overview, Settings and economics; batch page `/admin/production-planning/batch/{id}` with members, signing status, "Extra orders", value, confirm, extend once, cancel |
| S49 | Batch settings and economics moved to S46 Settings |

## 8. Success criteria (mandatory)

| SC | Criterion |
| --- | --- |
| SC-001 | No contract, deposit or payment exists for a batch order before its batch closes |
| SC-002 | No batch closes early on orders waiting for a sample |
| SC-003 | No signed price is above the batch price shown at registration |
| SC-004 | Fabric purchase (run confirmation) happens only after the signing window and only at or above the floor |
| SC-005 | Before a contract exists, every Shortfall or Cancelled batch lets each member order alone at the shown price difference |
| SC-006 | Joining without accepting the current Batch policy is refused (422 `POLICY_NOT_ACCEPTED`) |

## 9. Assumptions

- Capacity, setup, cutting and fabric figures are classroom assumptions until Dony provides measured values.
- Dony's process (consult → quote → design and sample → contract and deposit → sew → decorate → QC and deliver → invoice and balance → 15-day warranty) is preserved; Batch adds a free registration before the contract.

## 10. Open questions

| # | Question | Blocking? | Status |
| --- | --- | --- | --- |
| 1 | Measured Dony throughput and setup, cutting and fabric costs | Before operational use | Open; classroom values in use; defaults raised on 2026-12-20 to web-researched estimates |
| 2 | The Batch policy promises an official delivery date in the contract, but it is not computed after close nor printed (`docs/build/spec-sync.md` C-11) | No | Resolved 2026-12-22: computed at close, shown on S35 and printed in the contract |
| 3 | The Batch policy text still says an unanswered sample closes the order automatically and states the T − 5 sample cut-off; the system only warns and does not check the cut-off (`docs/build/spec-sync.md` C-12) | No | Partly resolved 2026-12-22: the no-answer wording now matches the system (warning, then staff may close and keep the fee; no auto-close). The owner said the sample-registration (T − 5 / T − 6) and sample-revision (T − 1) deadlines were removed from the policy, and `batch-2026-12-22.1` no longer states them. Closed (spec-sync C-27) |
| 4 | Should the order notice for a delivered sample (MFG-06) stop saying the order closes automatically if not answered in 1 working day, to match C-12? | No | Resolved 2026-12-22 (owner answer C-28): reworded |
| 5 | The official delivery date counts only the members' Ready garments. Orders added to the run before close can add sewing days that this date does not include. Should added garments count? | No | Resolved 2026-12-22 (owner answer C-29): yes; a signed contract keeps its date |

## 11. Traceability to DBIZ2

| Section | Source |
| --- | --- |
| 1–6 | `F-MER-001`–`F-MER-007`, UC-C06, UC-C16, UC-C17, UC-C18; owner decisions 2026-12-16/17 |
| FR to function | FR-001 → F-MER-001, F-MER-002, F-MER-003; FR-002 → F-MER-003, F-MER-004; FR-003 → F-MER-004; FR-004, FR-005, FR-007 → F-MER-006; FR-006 → F-MER-007; FR-008 → F-MER-005; FR-009 → F-MER-008 |
| 7 | Screens listed in section 7 |

## Completion checklist

- [x] Eligibility, targets, floor, maximum and closing date are defined.
- [x] No contract or money before close; contract after close with the official delivery date.
- [x] Sample timing never delays a batch.
- [x] Every shortfall before a contract has an order-alone option for the Customer.
- [ ] Replace classroom capacity and cost figures with Dony data.

Template source: DBIZ3 Product Design Package specification template.

DBIZ3, FTU.
