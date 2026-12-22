# Screen Spec: S40 Order Payment

| Field | Value |
|---|---|
| Screen ID | `S40` |
| Screen name | Order Payment |
| Actor | Customer (signed in, order owner) |
| Priority | Must (MVP) |
| Belongs to module | [MFG-06](../specs/spec-MFG-06.md) |
| Route | `/orders/{order_id}/payment?purpose=DEPOSIT\|BALANCE\|SERVICE_FEE`; another purpose or an invalid id returns 404; without a session the page redirects to `/login?return_to=…` |
| Mockup image | `img/S40-01-order-payment.png` |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). |


## 1. Purpose

**Shown when:** The Customer chooses "Pay deposit", "Pay remaining balance" or the service-fee payment on [S35](S35-customer-order-detail.md) (or a "Your turn" link on S34). The page simulates payment locally; no bank or VNPay is contacted.

**The user leaves this screen when:** The simulated payment succeeds (back to the order), or they choose "Return to order" or "My orders".

## 2. Mockup

![S40 screen mockup](img/S40-01-order-payment.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "Order Payment"; "Order #{number}" | Yes | — |
| 2 | Order summary | Totals | Order number, Subtotal, Flexible discount (legacy), Sample fee, Design service fee, Shipping, Demo tax, Order total | Yes | Server values. |
| 3 | Amount due | Fact | "Deposit due", "Balance due" or "Design and sample service fee due" | Yes | Server-derived from the purpose. |
| 4 | Payment method | Fact | "WeaveLink classroom demo"; "This screen simulates payment locally. No bank or VNPay is contacted." | Yes | — |
| 5 | Start demo payment / Retry demo payment | Button | Creates a Pending payment attempt ("Preparing…") | Yes | Idempotency-Key. |
| 6 | Simulate success / Simulate failure | Buttons | Records the simulated result | After start | — |
| 7 | Return to order | Link | Back to S35 | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading payment summary…" | Read pending |
| Load failed | "We couldn't load this payment." | Read error |
| Failed | "The demo payment failed. No money was taken. You can try again below." | Simulate failure |
| Action failed | "Payment action failed." | Server refusal (e.g. nothing due) |
| Succeeded | Return to the order with the new status | Simulate success |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Simulate success (DEPOSIT) | Activate | Payment Succeeded; order AwaitingDeposit → Confirmed; pipeline card moves to Closed Won | S35 |
| 2 | Simulate success (BALANCE) | Activate | Order Completed | S35 |
| 3 | Simulate success (SERVICE_FEE) | Activate | Approved cancellation completes, or the design fee is settled | S35 |
| 4 | Simulate failure | Activate | Attempt Failed; retry allowed | S40 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | The amount comes from the server; the client never sends it. | MFG-06 |
| SR-004 | All payments are simulated; pending attempts are not revenue. | MFG-06 |
| SR-005 | The deposit is allowed only after the contract is signed; the balance only after delivery. | MFG-06 |

### Acceptance scenarios

1. A successful demo deposit confirms the order and moves the pipeline card to Closed Won.
2. A failed attempt takes no money and offers "Retry demo payment".

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-06 FR-004 | Start and settle a simulated DEPOSIT, BALANCE or SERVICE_FEE attempt. |
| MFG-06 FR-007 | Pay the service fee owed on an approved cancellation request. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | None. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
