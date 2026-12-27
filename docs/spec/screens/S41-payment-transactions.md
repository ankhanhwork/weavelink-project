# Screen Spec: S41 Payment Transaction List

| Field | Value |
|---|---|
| Screen ID | `S41` |
| Screen name | Payment Transaction List |
| Actor | Sales Admin |
| Priority | Should |
| Belongs to module | [MFG-06](../specs/spec-MFG-06.md) |
| Route | `/admin/payments?purpose=&status=&refund_status=&date_from=&date_to=&q=&sort=&page=&page_size=` (breadcrumb "Sales / Payment transactions"; not a staff-menu item, it belongs to the Sales Pipeline area) |
| Mockup image | img/S41-01-payment-transactions.png |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Updated 2026-12-22 by Claude (spec sync 2, for Long): SERVICE_FEE in the Purpose filter (owner answer C-15). Owner answers 2026-12-22 applied (C-30). |


## 1. Purpose

**Shown when:** The Sales Admin opens Payment transactions to track deposits, balances, service fees and refunds.

**The user leaves this screen when:** They open a transaction ([S42](S42-payment-transaction-detail.md)) or its order (pipeline case page S54).

## 2. Mockup

![S41 screen mockup](img/S41-01-payment-transactions.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "Payment transactions"; "Track verified order deposits, balances and refunds."; "Payments are simulated for this classroom demo; no provider is contacted." | Yes | — |
| 2 | Filters | Chips | Search "Order or transaction", Purpose ("All purposes", DEPOSIT, BALANCE, SERVICE_FEE), Status ("All statuses", Pending, Succeeded, Failed), Refund ("Any refund", None, …), Date range, Sort (Newest, Amount); "Clear filters" | No | — |
| 3 | Transactions table | Table | Transaction, Order, Purpose, Amount (VND), Status, Refund, Paid at, Provider reference; actions "Open transaction", "Open order" | Yes | — |
| 4 | Note | Text | "Amounts and settlement are verified on the server. Pending attempts are not revenue. Open a transaction to reconcile it or follow its refund." | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading transactions…" | Read pending |
| Empty | "No transactions for these filters." | No rows |
| Invalid filter | Field message, e.g. "Choose DEPOSIT, BALANCE or SERVICE_FEE." | 422 |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Open transaction | Activate | Navigate | S42 |
| 2 | Open order | Activate | Pipeline case | S54 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Sales Admin only. | MFG-06 |

### Acceptance scenarios

1. Filtering Status = Pending lists only pending attempts, which do not count as revenue.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-06 FR-005 | Payment list and filters for reconciliation and refunds. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | The Purpose filter lacks SERVICE_FEE although the API accepts it; see C-15 in `docs/build/spec-sync.md`. | No | Resolved 2026-12-22 (owner answer C-15): SERVICE_FEE added to the filter. |
| 2 | A pay-then-confirm cancellation fee (MFG-06 BR-013) was not a payment transaction, so it was not listed here. Should it be? | No | Resolved 2026-12-22 (owner answer C-30): an order's fee is listed as a Succeeded SERVICE_FEE. A fee for a design request without an order is not listed. |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
