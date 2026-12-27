# Screen Spec: S42 Payment Transaction Detail

| Field | Value |
|---|---|
| Screen ID | `S42` |
| Screen name | Payment Transaction Detail |
| Actor | Sales Admin |
| Priority | Should |
| Belongs to module | [MFG-06](../specs/spec-MFG-06.md) |
| Route | `/admin/payments/{payment_attempt_id}` (breadcrumb "Sales / Payments / {first 8 characters}") |
| Mockup image | img/S42-01-payment-transaction-detail.png |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Updated 2026-12-22 by Claude (spec sync 2, for Long): refund wording (owner answer C-26). Owner answers 2026-12-22 applied (C-30, C-33). |


## 1. Purpose

**Shown when:** The Sales Admin opens a transaction from [S41](S41-payment-transactions.md). It shows the attempt, its timeline and refunds, and lets the Sales Admin reconcile a pending attempt or record a refund outcome.

**The user leaves this screen when:** They return to Payments or open the order.

## 2. Mockup

![S42 screen mockup](img/S42-01-payment-transaction-detail.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Summary | Facts | Transaction ID, Order, Purpose, Amount requested ("Immutable amount"), Amount received ("Not received yet — pending attempts are not revenue"), Status (Pending, Succeeded, Failed, Cancelled), Created, Settled ("Simulated payment · {time}" / "No money moved · {time}"), Provider reference | Yes | — |
| 2 | Manual reconciliation | Form | For a Pending attempt: Verified result (Succeeded / Failed), "Failure reason (if failed)", "How it was verified", "Reconciliation note"; "Record verified result" with confirm "Record this {purpose} as {outcome}? This cannot be changed later." | Conditional | "It settles through the same rules as checkout; a successful deposit confirms the order." |
| 3 | Refund | Section | Refund amount (the captured amount minus any fee an approved cancellation retained from the deposit, MFG-06 BR-013), with the text "Refunds return the captured amount, less any cancellation fee kept from the deposit."; Outstanding refund, "Request refund" (confirm "Request a refund of the captured amount?"), "Record refund succeeded", "Record refund failed", "Retry refund", "Last attempt failed" | Conditional | "Cancellation keeps the order Cancelled. A later payment cannot reactivate it." |
| 4 | Timeline | List | Events; "No events yet." | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading transaction…" | Read pending |
| Action failed | "Action failed." | Server refusal |
| Settled | Result locked | Recorded |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Record verified result | Confirm | Attempt settles; deposit success confirms the order | S42 |
| 2 | Request refund / record outcome | Confirm | Refund state changes; simulated, no bank contacted | S42 |
| 3 | Payments breadcrumb | Activate | Navigate | S41 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Reconciliation results and refund outcomes are final and audited. | MFG-06 |
| SR-004 | Refunds are simulated. Each refund returns the outstanding captured amount; for a DEPOSIT, fees retained by an approved cancellation are deducted first (MFG-06 BR-013). | MFG-06 |

### Acceptance scenarios

1. Recording a pending deposit as Succeeded confirms the order.
2. A failed refund can be retried.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-06 FR-005 | Reconcile a Pending attempt and record refund outcomes. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | The Refund section says "No partial refunds" although the outstanding refund already deducts fees retained from the deposit; see C-26 in `docs/build/spec-sync.md`. | No | Resolved 2026-12-22 (owner answer C-26): text reworded; the buttons read "Request refund" and "Retry refund" (C-33). A SERVICE_FEE transaction has no refund (C-30). |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
