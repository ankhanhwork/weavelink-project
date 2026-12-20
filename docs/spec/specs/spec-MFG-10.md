# Spec Document: Batch Production for Small Orders (Merge)

| Field | Value |
| --- | --- |
| Module ID | `MFG-10` |
| Module name | Order Optimization (Merge) — Batch |
| Spec version | v5.1 |
| Author (team member) | Group B |
| Date | 2026-12-20 |
| Status | Owner-agreed Group B policy (2026-12-17); classroom figures, not Dony-measured operating data |
| Approved by (Client role) | Owner decision in the 2026-12-16/17 design review; replaces v4.2 |
| DBIZ2 source | Function List MFG-10, `F-MER-001`–`F-MER-007`; UC-C06, UC-C17, UC-C18, UC-C16; screens S30, S33, S35, S37, S13, S46 |

---

## Summary (read this first)

Small orders are expensive because Dony cuts and sews each one separately. A **Batch** gathers several small orders with the **same garment model, fabric and fabric colour** into one shared cutting and sewing run. Each order keeps its own print or embroidery, applied separately after sewing.

- **Customer:** pays a price between the order-alone tier and the batch-target tier (the customer keeps 60% of the gap by default, BR-017) in exchange for waiting until the batch closes (at most 7 days).
- **Dony:** wins small orders it would otherwise lose, buys fabric by lot, sets up the line once per batch, and keeps at least a 30% margin on every tier (MFG-04).
- **Key rules:**
  - Joining a batch is a free registration. No contract is signed and no money is taken before the batch closes.
  - After the batch closes, the customer signs the contract and pays the 50% deposit within 1 working day. The contract carries the official delivery date.
  - Dony buys fabric only after counting the signed orders.
  - A batch never waits for anyone's sample.
  - A batch needs at least 3 orders (default) as well as enough garments (BR-016).
  - Sales Admin edits batch sizes, minimums, windows, holidays, capacity and the Dony cost estimates in **Production planning → Settings**; no code change is needed.

v5.1 (2026-12-20) adds the minimum order count (BR-016), the customer price share (BR-017), editable settings and the full economics formula with a coordination cost (§5.4). v5.0 replaces the v4.2 flexible-order model entirely: the 5% / 250,000 VND incentive, the 7 + 8–14 working-day calendar, S31/S32 production terms and human-approved merge recommendations are retired. Orders created under v4.2 keep their stored terms.

## 1. Purpose and scope (mandatory)

MFG-10 owns batches: their eligibility, lifecycle, progress, closing rules and membership, and the batch economics shown to Staff. MFG-06 owns quotes, orders, samples, contracts, deposits, balances and refunds. MFG-07 owns fulfilment transitions after production starts. MFG-09 renders contracts. MFG-04 owns price tiers, unit cost and the 30% margin guard.

The commercial principle is **a better quantity tier in exchange for waiting for others**. Batch price is the normal MFG-04 tier price of the batch target, never a separate discount.

## 2. Actors (mandatory)

| Actor | Role |
| --- | --- |
| Customer (Business Buyer or Individual) | Chooses order alone or a batch, registers, approves the sample if required, signs and pays after close, chooses an option when a batch falls short |
| Sales Admin | Enables batch per product, opens batches ahead for key models, confirms each closed batch can run, extends a batch once or cancels it, handles exceptions |
| Sales (assigned) | Receives shortfall notices and contacts affected customers |
| System | Opens, counts, closes and rolls over batches, computes dates, sends notices, applies the timeouts below; never starts production |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1: Choose order alone or join a batch

1. Given an order of 10–299 garments on a batch-enabled product with a capacity profile, when the Customer creates the order (S30), then the system shows **Order alone** (own quantity tier, production right after the deposit) and **Join a batch**, listing open batches with the same batch key whose latest delivery date fits the Customer's needed-by date.
2. Each listed batch shows the batch price, the order-alone price, progress as "Ready / Waiting for sample / Target", the closing date T and an **estimated** delivery date.
3. Given no fitting open batch, the system offers **Start a new batch** with any target the order may join, its price, T and estimated date.
4. Given a needed-by date earlier than the estimated delivery date of every batch option, only Order alone is offered.

### US-2: Register and prepare the sample

1. Registration is free; it reserves a place and adds the order to the batch progress.
2. If the order requires or requests a sample (MFG-06 sample rules), Dony makes and ships it while the batch is open. The order counts as **Ready** only after the sample is approved; an order without a sample is Ready on registration.
3. Registering with a sample is allowed until T − 5 working days (T − 6 outside Dony's city).
4. The Customer must approve or request a revision within 1 working day after receiving the sample; otherwise the order closes automatically (the sample fee is kept; the sample stays valid for 30 days).
5. A revision is offered only if it can finish before T − 1 working day; otherwise the system says the order will move to the next batch.

### US-3: Close the batch, sign and run

1. The batch closes early when **Ready** quantity reaches the target and at least the minimum number of orders (default 3) are Ready, or at T.
2. At close, orders still waiting for a sample move to the next batch with the same key (opened if needed).
3. Each Ready order then has 1 working day to sign the contract and pay the 50% deposit. The contract carries the batch price and the official delivery date.
4. After the signing window, the system counts signed garments and signed orders. At or above the floor and the minimum order count, Sales Admin confirms the run (fabric and line availability) within 1 working day and Dony buys fabric.
5. Production cuts and sews the batch together; print and embroidery, QC, packing and delivery are per order. Balance is collected after receipt as in MFG-06.

### US-4: Shortfalls

1. At T with Ready quantity below the floor, or fewer Ready orders than the minimum, the system notifies the registered Customers and Sales. Each Customer chooses: **wait** (the batch is extended once, only if every member's needed-by date still fits) or **order alone** at their own tier price. No money is at stake yet.
2. After the signing window, if signed garments are below the floor or signed orders are fewer than the minimum, each signed Customer chooses: wait for the next batch, order alone (pay the tier difference, production starts immediately) or cancel with a full deposit refund. These options are written in the contract.
3. A Customer who registers and then does not sign twice within 30 days cannot join batches for the next 30 days.

### Edge cases

| Case | Behaviour |
| --- | --- |
| A late registrant's quantity would reach the target while waiting for a sample | Not counted; the batch does not close early on it |
| Customer dislikes the sample for any reason | Leaves the batch; only the sample fee is lost |
| Order would push the batch above its maximum | Never split; goes to the next batch with the same key or a new one |
| Batch exceeds its target (e.g. Batch 100 reaches 150) | Signed prices do not change |
| Needed-by date too early for any batch | Only Order alone |
| Customer wants another quantity after signing | Treated as cancel and re-order under MFG-06 rules; the new quantity must fit the batch's accepted range |
| Fabric or line unavailable when the batch closes | Sales Admin does not confirm; signed Customers choose order alone when available (new date) or a full refund |
| Batch reaches T with no registration | Closes silently |
| Different decoration methods inside one batch | Allowed; decoration is per order |
| Product often fails to fill | Sales Admin disables batch for that product (S46 report) |

## 4. Flows (mandatory)

### 4.1 Usage flow

1. Final design approved → S30 create order → choose **Join a batch**.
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
  S-->>C: Sign contract + 50% deposit within 1 working day (official date)
  C->>S: Sign and pay
  S->>A: Signed garments >= floor -> confirm run
  A->>S: Confirm (fabric and line available)
  S-->>C: In production; delivery by the contract date
```

### 4.3 State machine: Batch

```mermaid
stateDiagram-v2
  [*] --> Open: first customer joins
  Open --> Signing: (Ready >= target, or closing date T passed with Ready >= floor) and Ready orders >= minimum
  Open --> Shortfall: T passed with Ready < floor (70% of target) or Ready orders < minimum
  Shortfall --> Open: Sales Admin extends (once)
  Open --> Cancelled: Sales Admin cancels
  Shortfall --> Cancelled: Sales Admin cancels
  Signing --> Cancelled: Sales Admin cancels
  Signing --> Confirmed: signing window over, signed garments >= floor and signed orders >= minimum (Sales Admin confirms)
  Confirmed --> Completed: later (state exists, no transition built yet)
  Cancelled --> [*]
  Completed --> [*]
```

- Signing window = 1 working day after the batch closes (BR-009). Customers in a Shortfall or Cancelled batch may switch to **order alone** before signing (US-4).
- Not automated yet: a Signing batch whose signed garments stay below the floor is cancelled by Sales Admin by hand.

### 4.4 State machine: Order registration in a batch

```mermaid
stateDiagram-v2
  [*] --> Reserved: registered, sample required or requested
  [*] --> Ready: registered, no sample needed
  Reserved --> Ready: sample approved
  Reserved --> Reserved: batch closes first, moved to the next open batch with the same product, fabric and colour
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
| FR-001 | Compute eligibility and batch options server-side from quantity, product settings, capacity profile, needed-by date and open batches |
| FR-002 | Create, list and close batches; keep one active registration per order |
| FR-003 | Track progress as Reserved, Ready and Signed quantities |
| FR-004 | Close early on Ready ≥ target; close at T otherwise; roll waiting-for-sample orders to the next batch |
| FR-005 | Open a 1-working-day signing window at close and count signed garments when it ends |
| FR-006 | Apply the shortfall options and notices of US-4 |
| FR-007 | Let Sales Admin confirm, extend once or cancel a batch, with audit |
| FR-008 | Show per-batch estimated economics from Staff-entered parameters |

### 5.1 Input / Output contract

| Operation | Input | Output |
| --- | --- | --- |
| Batch options | product version, design version, size quantities, needed-by date | order-alone price; list of {batch_id or new, target, price, ready, waiting, T, estimated delivery} |
| Register | order_id, batch_id or new target, expected version | registration, progress |
| Close | batch_id (system or Sales Admin) | closed batch, signing deadline, rolled orders |
| Confirm run | batch_id, expected version | confirmed batch, production start allowed |
| Shortfall choice | order_id, wait / alone / cancel | updated order and batch |

### 5.2 Business rules

| BR | Rule |
| --- | --- |
| BR-001 | Batch key = garment model (product) + fabric (material profile) + fabric colour |
| BR-002 | Eligible orders: 10–299 garments, batch enabled on the product, an active capacity profile, latest delivery date ≤ needed-by date. Business Buyers and Individuals are both eligible |
| BR-003 | Targets: Batch 50 accepts 10–49 garments at the 50–99 tier; Batch 100 accepts 10–99 at the 100–299 tier; Batch 300 accepts 10–299 at the 300–499 tier. An order may join only a target above its own quantity |
| BR-004 | Floor = 70% of target (35 / 70 / 210). Targets and the floor percentage are Staff-editable settings (targets 11–300 garments) |
| BR-005 | Maximum = garments the profile sews in 5 working days; orders are never split. Products whose maximum is below 300 do not offer Batch 300 |
| BR-006 | Closing date T ≤ 7 calendar days after opening and ≤ earliest member needed-by date − (sewing days + finishing days + 1 buffer working day) |
| BR-007 | No contract, deposit or payment before close. Registration is free |
| BR-008 | Early close counts only Ready orders (no sample needed, or sample approved) |
| BR-009 | Signing window: 1 working day after close. Dony buys fabric only after counting signed garments |
| BR-010 | Signed price is the batch price shown at registration (BR-017) and never changes, even when the batch exceeds its target or settings are edited later |
| BR-011 | A batch is extended at most once and never for a sample |
| BR-012 | Shortfall and fallback options follow US-4; a cancelled signed order is refunded in full under MFG-06 |
| BR-013 | Two unsigned registrations within 30 days block batch joining for 30 days |
| BR-014 | A batch never waits for a sample; sample timing follows US-2 and MFG-06 |
| BR-015 | After confirmation, cancellation follows the normal MFG-06 rules (deposit not refunded) |
| BR-016 | Minimum orders per batch = 3 (Staff-editable). A batch closes early, closes at T or is confirmed only with at least this many Ready (respectively signed) orders; otherwise it is a Shortfall |
| BR-017 | Batch price per garment = order-alone tier price + customer share × (batch-target tier price − order-alone tier price). Customer share = 60% by default (Staff-editable, 0–100%); the result is rounded to whole VND |

### 5.3 Dates and capacity

- Sewing days = ceil(batch garments ÷ daily capacity); finishing days per profile (+1 for embroidery).
- Estimated delivery (shown before close) = T + 1 signing day + sewing days + finishing days.
- Official delivery (contract) is computed the same way from the actual close date.
- Default capacity profiles (classroom figures, Staff-editable):

| Garment type | Garments per working day | Finishing working days | Maximum batch |
| --- | --- | --- | --- |
| T-shirt | 200 | 1 | 600 |
| Polo | 120 | 1 | 600 |
| Shirt / uniform | 80 | 2 | 400 |
| Jacket / hoodie | 50 | 2 | 250 (Batch 50 and 100 only) |
| Cap | 150 | 1 | 600 |

### 5.4 Economics shown to Staff

All figures are estimates from Staff-entered parameters (setup cost per run, cutting cost per run, coordination cost per batch, fabric lot saving %, unit cost) and are labelled "estimate from saved parameters". They are edited in Production planning → Settings (screen S49 is merged there) and count Open, Signing and Confirmed batches.

- Customer saving = (order-alone tier price − batch price) × garments.
- Fabric lot saving = fabric lot saving % × unit cost × garments in the batch.
- Dony saving = (members − 1) × (setup + cutting) + fabric lot saving − coordination cost (once per batch with two or more members).
- Net = Dony saving − total customer saving. The console shows Dony saving and customer saving as two separate figures beside revenue in batches.

Illustration with the default parameters (setup 780,000, cutting 250,000, coordination 90,000, fabric 3% of 40,000 per garment): 4 customers, 60 polos → 3 × 1,030,000 + 72,000 − 90,000 = 3,072,000 Dony saving; customer saving 216,000 (60% of a 360,000 tier gap) → net ≈ **+2,856,000 VND**. The defaults are estimates: setup is about 2–4 hours of changeover for an 8–10 person line, and must be replaced by Dony-measured values.

### Analytics evidence integration (MFG-11)

MFG-11 may report batch fill rate, early-close rate, shortfall rate, signing conversion, customer saving and estimated net per product.

## 6. Key entities (mandatory)

| Entity | Attributes | Relationships |
| --- | --- | --- |
| Batch | id, product_id, material_profile_id, fabric colour, target (50/100/300), floor, maximum, status (Open, Signing, Confirmed, InProduction, Completed, Cancelled), opened_at, closes_on (T), extended, closed_at, signing_deadline, confirmed_by/at, version | Reuses the production batch table; one capacity profile |
| BatchRegistration | batch_id, order_id, quantity, state (Reserved, Ready, Signed, Rolled, Left), registered_at, ready_at, signed_at | One active registration per order |
| BatchShortfallChoice | registration, choice (wait, alone, cancel), chosen_at | Drives MFG-06 order and refund changes |
| BatchJoinBlock | customer_id, until | From BR-013 |
| ProductionCapacityProfile | production type, material, daily capacity, finishing days | Shared with MFG-04/S19 |
| BatchSettings | targets, floor %, open days, extension, signing window, sample-response window, longest sewing run, minimum orders, customer share %, setup cost, cutting cost, coordination cost, fabric lot saving %, version | Staff-entered singleton (Production planning → Settings); holidays are a separate list |

## 7. Screens involved

| Screen | Behaviour |
| --- | --- |
| S18 / S19 | Enable batch per product; unit cost; capacity profiles |
| S30 | Order alone vs Join a batch, progress, estimated date |
| S31 / S32 | Retired by v5.0 |
| S33 / S38 / S40 | Contract and 50% deposit after close, with the official date |
| S35 / S37 / S13 | Batch status, signing deadline, shortfall choices and notices for Customer and Staff |
| S46 | Batch list and actions: progress, T, empty batches, confirm, extend once, cancel, economics |
| S49 | Batch economics parameters |

## 8. Success criteria (mandatory)

| SC | Criterion |
| --- | --- |
| SC-001 | No contract, deposit or payment exists for a batch order before its batch closes |
| SC-002 | No batch closes early on orders waiting for a sample |
| SC-003 | Every signed price equals the batch tier price at registration and never changes |
| SC-004 | Fabric purchase (run confirmation) happens only after the signing window and only at or above the floor |
| SC-005 | Every shortfall leaves each Customer a no-loss option (wait, order alone, or full refund) |

## 9. Assumptions

- Capacity, setup, cutting and fabric figures are classroom assumptions until Dony provides measured values.
- Dony's process (consult → quote → design and sample → contract and deposit → sew → decorate → QC and deliver → invoice and balance → 15-day warranty) is preserved; Batch adds a free registration before the contract.

## 10. Open questions

| # | Question | Blocking? | Status |
| --- | --- | --- | --- |
| 1 | Measured Dony throughput and setup, cutting and fabric costs | Before operational use | Open; classroom values in use; defaults raised on 2026-12-20 to web-researched estimates |

## 11. Traceability to DBIZ2

| Section | Source |
| --- | --- |
| 1–6 | `F-MER-001`–`F-MER-007`, UC-C06, UC-C16, UC-C17, UC-C18; owner decisions 2026-12-16/17 |
| 7 | Screens listed in section 7 |

## Completion checklist

- [x] Eligibility, targets, floor, maximum and closing date are defined.
- [x] No contract or money before close; contract with official date after close.
- [x] Sample timing never delays a batch.
- [x] Every shortfall has a no-loss option for the Customer.
- [ ] Replace classroom capacity and cost figures with Dony data.

Template source: DBIZ3 Product Design Package specification template.

DBIZ3, FTU.
