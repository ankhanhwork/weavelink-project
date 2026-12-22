# Screen Spec: S34 Customer Order List

| Field | Value |
|---|---|
| Screen ID | `S34` |
| Screen name | Customer Order List |
| Actor | Customer (signed in) |
| Priority | Must (MVP) |
| Belongs to module | [MFG-06](../specs/spec-MFG-06.md), [MFG-07](../specs/spec-MFG-07.md) |
| Route | `/orders?q=&status=`; without a session the page redirects to `/login?return_to=%2Forders` |
| Mockup image | `img/S34-01-customer-orders.png` |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Updated 2026-12-22 by Claude (spec sync 2, for Long): five-step progress, contract and delivery waiting lines, My quote requests link. |


## 1. Purpose

**Shown when:** The Customer opens My orders from the account menu, after placing an order, or from a notification. Each order is a card with its progress and the step that is the Customer's to take.

**The user leaves this screen when:** They open an order ([S35](S35-customer-order-detail.md)), take the next step (S35 or [S40](S40-order-payment.md)), choose "Create order" (to My designs S25), or "Order again".

## 2. Mockup

![S34 screen mockup](img/S34-01-customer-orders.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Breadcrumb and heading | Heading | "My account / My orders"; "Every order from design to delivery, and the step that is yours to take."; link "My quote requests" (`/quote-requests`, MFG-06 BR-024) | Yes | — |
| 2 | Search | Input | "Order number or product" (`q`) | No | Trimmed. |
| 3 | Status filter | Select | "All statuses" and each order status (`status`); "Clear filters" | No | Allowlisted; otherwise "This filter could not be applied. Clear filters and try again." |
| 4 | Order card | Card | Order number, product, garment thumbnail, status, total, "Progress: step N of 5" over Sample, Contract, Deposit, Production, Delivery (the steps before the contract, including any older digital approval, count as Sample) | Yes | — |
| 5 | Your turn | Next-step link | "Approve the digital design" (older orders and sample revisions only), "Check and approve the sample", "Review the contract" (only once the contract is Ready), "Pay the deposit", "Confirm you received it" (only after Dony verified delivery), "Pay the remaining balance"; otherwise a status line ("Dony will prepare your sample", "Dony is making your sample", "Dony is preparing your contract", "Confirmed · waiting for production", "Dony is sewing your order", "Your order is on the way", "Delivered and paid", "This order was cancelled") | Yes | — |
| 6 | Card actions | Buttons | "Edit" (only while a sample revision is requested; opens the revised sample quote form, S30), "Cancel" (confirm "Cancel order {number}? You will be asked for a reason on the next screen before it is cancelled."), "Order again" / "Order this design again" | Conditional | Order again: "Re-save design" when the product changed, "Contact Dony" for a changed Dony design, "No longer sold" for a discontinued product. |
| 7 | Create order | Link | "Create order" → My designs | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading your orders…" | First read |
| Empty | "No orders yet"; "Choose a saved design to start a made-to-order order." | No orders |
| No match | "No orders match your filters"; "Try a different search or status." | Filters |
| Error | "We couldn't load your orders. Check your connection and try again." | Read failure |
| Session expired | "Your session has ended. Please sign in again." | 401 |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Order card | Activate | Open the order | S35 |
| 2 | Your turn link | Activate | Open the step | S35 / S40 |
| 3 | Cancel | Confirm | Open the order's cancel section | S35 |
| 4 | Order again | Activate | New order from the same design | S30 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | The list contains only the signed-in Customer's orders. | MFG-06 |

### Acceptance scenarios

1. An order waiting for deposit shows "Pay the deposit" as Your turn.
2. A discontinued product shows "No longer sold" instead of Order again.
3. A `PendingContract` order whose contract is not generated yet shows "Dony is preparing your contract", not a Your turn link.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-06, MFG-07 | Order list, progress and next action. |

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
