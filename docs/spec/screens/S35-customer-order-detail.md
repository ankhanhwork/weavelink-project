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
| Status | Synced with the website 2026-12-22 (spec-sync step 2). |


## 1. Purpose

**Shown when:** The Customer opens an order from [S34](S34-customer-orders.md), after placing it on [S33](S33-order-summary.md), or from a notification. The page shows the order's progress and the one action that is the Customer's to take: approve the digital design, approve the sample, sign the contract, pay, confirm receipt, or request cancellation.

**The user leaves this screen when:** They pay ([S40](S40-order-payment.md)), revise the design (S20), request a replacement sample quote (S30), download the contract PDF, or go back to My orders.

## 2. Mockup

![S35 screen mockup](img/S35-01-customer-order-detail.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "My orders / Order detail"; "Order #{number}"; status badge; "Order total" | Yes | — |
| 2 | Order progress | Stepper | Digital approval, Sample preparing, Sample shipped, Contract, Deposit, In production, Shipped, Delivered / awaiting balance, Completed | Yes | — |
| 3 | Next action card | Card | "Approve your digital design" ("Approve digital design"); "Dony is preparing your sample"; "Your sample has been shipped" with "Approve received sample", Answer by; "Review and sign your contract" ("Go to contract"); "Pay your deposit" ("Pay deposit"); "Your order is in production"; "Your order has been shipped" with "Confirm delivery received"; "Pay the remaining balance" | Yes | Server decides the step. |
| 4 | Sample revision | Actions | "Revise design", "Request replacement sample quote" ("Save a revised design, then request its replacement sample quote. Your earlier sample and design stay on record.") | Conditional | While the sample is under review. |
| 5 | Batch box | Panel | Batch status (Open, Reserved, Signing, Confirmed, Shortfall, Expired, Left, Cancelled) with the matching message, e.g. "The batch has closed. Sign the contract and pay the deposit by {date} to keep your place."; "Order alone instead" (confirm the new merchandise price) | Batch orders | "Could not switch." |
| 6 | Contract (`#contract`) | Section | Contract number, version, "Download contract PDF"; signing form — see [S38](S38-customer-contract.md) | After sample approval | — |
| 7 | Order details | Facts | Order ID, Product, Design version, Design files, Quantity, Buyer, Citizen ID (last 4 digits), Contact, Recipient, Delivery address | Yes | Snapshots. |
| 8 | Order summary | Totals | Merchandise total, Discount / Flexible discount, Sample fee, Design fee, Shipping, Tax (demo), Order total | Yes | — |
| 9 | Payment schedule | Facts | Deposit (Ready, Paid), Balance ("Due 7 calendar days from customer receipt or automatic receipt confirmation", "Due by {date}", "Overdue since {date} · no late fee"); Standard production · 7 calendar days from your verified deposit, or the batch note | Yes | — |
| 10 | Shipments | Facts | Sample shipment details and Order shipment: Courier, Tracking number, Shipped on, Received, Delivery verified, Auto-confirms receipt | Conditional | — |
| 11 | Payments & refunds | Table | Purpose (Deposit, Balance, Design fee, Sample fee), status (Pending, Succeeded, Failed, Expired), refunds; "Continue deposit payment" / "Continue balance payment" for a pending attempt | Yes | Simulated. |
| 12 | Cancel order | Collapsible section | Explanation by case: immediate ("Dony has not started any chargeable work…"), Dony approval with refund minus incurred fees, or Dony approval then payment of the incurred design and sample fees within 1 working day; Cancellation reason; "Confirm cancellation" / "Send cancellation request"; after a request "You asked to cancel this order. Waiting for Dony to approve." and "Keep my order (withdraw request)" | Before production | MFG-06 FR-007. See C-10. |
| 13 | Activity | Timeline | Order events | Yes | — |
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
| 1 | Approve digital design / received sample | Activate | Status moves on; the pipeline card follows | S35 |
| 2 | Pay deposit / balance / service fee | Activate | Open simulated payment with `purpose` | S40 |
| 3 | Sign contract | Password, code, name, consent | Contract signed; deposit unlocked | S35 |
| 4 | Confirm delivery received | Activate | Receipt recorded; balance due date set | S35 |
| 5 | Request replacement sample quote | Activate | Opens the revision form | S30 |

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
| 1 | Orders from a design request or with sample work started return `CANCEL_REQUEST_REQUIRED` but the page has no separate request button; see C-10 in `docs/build/spec-sync.md`. | No | Open |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
