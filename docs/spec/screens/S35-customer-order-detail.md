# Screen Spec: S35 Customer Order Detail

| Field | Value |
|---|---|
| Screen ID | `S35` |
| Screen name | Customer Order Detail |
| Actor | Customer (signed in, order owner) |
| Priority | Must (MVP) |
| Belongs to module | [MFG-06](../specs/spec-MFG-06.md), [MFG-07](../specs/spec-MFG-07.md), [MFG-09](../specs/spec-MFG-09.md) (contract signing), [MFG-10](../specs/spec-MFG-10.md) (batch) |
| Route | `/orders/{order_id}`; the contract section is the anchor `#contract` (see S38) |
| Mockup image | `img/S35-01-customer-order-detail.png` |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Updated 2026-12-22 by Claude (spec sync 2, for Long): no digital-approval step for new orders, contract review layout, pay-then-confirm cancellation, official batch delivery date. spec sync 3 (code at `4a17a2ec`, 2026-12-22): sample revision only for orders already in that cycle, sleeve images, size order. Owner answers 2026-12-22 applied (C-31, C-42). |


## 1. Purpose

**Shown when:** The Customer opens an order from [S34](S34-customer-orders.md), after placing it on [S33](S33-order-summary.md), or from a notification. The page shows the order's progress and the one action that is the Customer's to take: approve the sample, sign the contract, pay, confirm receipt, or cancel (older orders may still ask to approve the digital design).

**The user leaves this screen when:** They pay ([S40](S40-order-payment.md)), (only for an order already in a revision cycle) revise the design (S20) or request a replacement sample quote (S30), view or download the contract PDF, or go back to My orders.

## 2. Mockup

![S35 screen mockup](img/S35-01-customer-order-detail.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "My orders / Order #{number}"; "Order #{number}" with status badge; "Placed on {date} \| {SKU} {product} \| {qty} pcs". While `PendingContract`: checkout header "Review the contract" with "{number} · {product} · {qty} pcs · Placed on {date}" and the status badge | Yes | — |
| 2 | Order progress | Stepper | Order placed, Sample preparing, Sample shipped, Contract, Awaiting deposit, Confirmed, In production, Shipped, Delivered / awaiting balance, Completed; "Digital approval" is shown first only for an order that is (or was cancelled while) `AwaitingDigitalApproval`. For an order without a sample the two sample steps show "–" and "Skipped". | Yes | — |
| 3 | Next action card | Card | "Approve your digital design" ("Approve digital design"; older orders only); "Dony is preparing your sample"; "Your sample has been shipped" with "Approve received sample", Answer by, "Contact Dony" (opens S14) and "If it does not, contact Dony about a new sample, or send a cancel request below." (there is no form to ask for a changed sample; Sales Admin makes a new one, MFG-06 US-2.6); "Review and sign your contract" ("Go to contract") or "Dony is preparing your contract", each with "Your sample is approved…" or, without a sample, "Your design is approved…"; "Pay your deposit" ("Pay deposit"); "Your order is in production"; "Your order has been shipped" with "You can confirm receipt once Dony has verified the delivery." until delivery is verified, then "Confirm delivery received"; "Pay the remaining balance" | Yes | Server decides the step. |
| 4 | Sample revision | Actions | "Revise design", "Request replacement sample quote" ("Save a revised design, then request its replacement sample quote. Your earlier sample and design stay on record.") | Conditional | Only for an order already in a revision cycle (`AwaitingDigitalApproval`); no page starts a new one (MFG-06 US-2.6). |
| 5 | Batch box | Panel | Batch status (Open, Reserved, Signing, Confirmed, Shortfall, Expired, Left, Cancelled) with the matching message, e.g. "The batch has closed. Sign the contract and pay the deposit by {date} to keep your place."; while the contract is being made, "Dony is preparing your contract"; "The batch reached {n} garments, so you pay the lower Batch {n} price." when the price went down (MFG-10 BR-010); "Order alone instead" (confirm the new merchandise price), also when the batch closed before the sample was approved and no later batch fits; after the batch closes "Official delivery date: {date}" (owner answer C-11) | Batch orders | "Could not switch." |
| 6 | Contract (`#contract`) | Section | Status, "Version {n} · prepared by Dony for order #{number}", Approved sample (or "None. This order went to contract without a sample."), "View contract", "Download contract PDF", "Contract fingerprint (SHA-256)"; signing form — see [S38](S38-customer-contract.md) | After sample approval, or after ordering without a sample | — |
| 7 | Order details | Facts | Order ID, Product, Quantity (sizes from smallest to largest), Design version (short reference "#XXXXXXXX", full ID on hover), Buyer, Contact, Citizen ID (last 4 digits), Recipient, Delivery address; Design files (front, back, left and right sleeve images when present, logos, technical drawing, other files) in their own section | Yes | Snapshots. |
| 8 | Order summary | Totals | Merchandise total, Discount / Flexible discount, Sample fee, Design fee, Shipping, Tax (demo), Order total | Yes | — |
| 9 | Payment schedule | Facts | Deposit (Ready, Paid), Balance ("Due 7 calendar days from customer receipt or automatic receipt confirmation", "Due by {date}", "Overdue since {date} · no late fee"); Standard production · 7 calendar days from your verified deposit, or the batch note | Yes | — |
| 10 | Shipments | Facts | Sample shipment details and Order shipment: Courier, Tracking number, Shipped on, Received, Delivery verified, Auto-confirms receipt | Conditional | — |
| 11 | Payments & refunds | Table | Purpose (Deposit, Balance, Design fee, Sample fee), status (Pending, Succeeded, Failed, Expired), refunds; "Continue deposit payment" / "Continue balance payment" for a pending attempt | Yes | Simulated. |
| 12 | Cancel order | Collapsible section | Normal orders: explanation by case: immediate ("Dony has not started any chargeable work…"), Dony approval with refund minus incurred fees, or Dony approval then payment of the incurred design and sample fees within 1 working day; Cancellation reason; "Confirm cancellation" / "Send cancellation request"; after a request "You asked to cancel this order. Waiting for Dony to approve." and "Keep my order (withdraw request)" | Before production | MFG-06 FR-007. |
| 12a | Cancel request (pay-then-confirm) | Button and dialog | Orders from a design-service request or with a sample record (MFG-06 BR-013): "Cancel request" → Cancellation reason with "Back" / "Send cancel request" → dialog "Are you sure you want to cancel?" with "To cancel, you need to pay the fee for the work already done. Dony confirms your payment before the cancellation." and the fee, or "No fee is due."; "Keep" / "Pay and send request" (or "Cancel request" with no fee). Afterwards: "Fee paid. Waiting for Dony to confirm your cancellation. {fee}" or "Cancelled by the customer · Paid (simulated) {fee}" | Before production | Reason 1–500 characters; 409 `CANCELLATION_CONFLICT` "The cancel request changed. Reload the page." when the request or fee changed meanwhile. |
| 13 | Activity | Timeline | Order events; the automatic digital approval at ordering is not listed; an older approval without a sample shows "· no physical sample" | Yes | — |
| 14 | Need help? | Aside | "Contact us →" | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading order…" | Read pending |
| Action failed | "Action failed." | Server refusal |
| Receipt recorded | "Receipt recorded. The balance is due by {date}." / "Receipt recorded. The zero balance completed this order." | Confirm delivery |
| Cancelled | "Order cancelled"; "Cancelled on {date}" | Status Cancelled |
| Completed | "Order completed"; "All payments are settled. Thank you for ordering with Dony." | Status Completed |
| Fee lapsed | "The service fee was not paid in time, so the cancellation lapsed. Your order continues." | Service fee unpaid |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Approve received sample (or digital design of an older order) | Activate | Status moves on; the pipeline card follows | S35 |
| 2 | Pay deposit / balance / service fee | Activate | Open simulated payment with `purpose` | S40 |
| 3 | Sign contract | Password, code, name, consent | Contract signed; deposit unlocked | S35 |
| 4 | Confirm delivery received | Activate | Receipt recorded; balance due date set | S35 |
| 5 | Request replacement sample quote | Activate | Opens the revision form | S30 |
| 6 | Pay and send request | Confirm in dialog | Fee recorded as paid (simulated); the order waits for Sales Admin to confirm, then is cancelled. With no fee the order is cancelled at once | S35 |
| 7 | View contract | Activate | Opens the contract PDF in a new tab | PDF |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Only the order owner can open the order; others get 404. | MFG-06 |
| SR-004 | The deposit unlocks only after the contract is signed. The balance is due 7 calendar days after receipt (confirmed by the Customer or automatically); there is no late fee. | MFG-07 |
| SR-005 | Payments and refunds are simulated; notices are in-app, plus one email when the order is placed and one when delivery is verified (owner decision 2026-12-22). | Project baseline |

### Acceptance scenarios

1. An order with no chargeable work cancels at once with nothing charged.
2. After the contract is signed, "Pay deposit" opens S40 with `purpose=DEPOSIT`.
3. A batch order in Shortfall offers "Order alone instead" with the higher price.
4. A new order without a sample opens at "Contract" with the sample steps marked Skipped; no "Approve digital design" action is shown.
5. An order from a design-service request with a design fee: "Pay and send request" shows "Fee paid. Waiting for Dony to confirm your cancellation."; the order is cancelled only after Sales Admin confirms.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-06/FR-004 to FR-007 | Approvals, receipt and cancellation. |
| MFG-07 | Payment schedule and links to S40. |
| MFG-09 | Contract signing (S38). |
| MFG-10 | Batch box and order-alone switch. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | Orders from a design request or with sample work started return `CANCEL_REQUEST_REQUIRED` but the page has no separate request button; see C-10 in `docs/build/spec-sync.md`. | No | Resolved 2026-12-22 (owner answer C-10): element 12a, pay-then-confirm. |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
