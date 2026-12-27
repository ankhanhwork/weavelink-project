# Screen Spec: S56 Customer Profile

| Field | Value |
|---|---|
| Screen ID | `S56` |
| Screen name | Customer Profile |
| Actor | Sales Admin; Sales (currently assigned customers) |
| Priority | Could (MVP) |
| Belongs to module | [MFG-08](../specs/spec-MFG-08.md) (FR-010) |
| Route | `/admin/customers/{id}` and `/consultant/customers/{id}` |
| Mockup image | img/S56-01-customer-profile.png |
| Status | New in spec-sync step 2 (2026-12-22), written from the current website.; owner answers 2026-12-22 (C-03) |


## 1. Purpose

**Shown when:** A staff user opens a customer from [S55](S55-customer-directory.md). It is a read-only view of one customer's account, value, orders, designs and payments.

**The user leaves this screen when:** They go back to Customers, open a case on the pipeline ([S54](S54-sales-case-page.md)), or follow a staff-menu link.

## 2. Mockup

![S56 Customer profile](img/S56-01-customer-profile.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header | Heading + badges | Customer name; customer type (B2B – Business Buyer, B2C – Individual Buyer); account status (Verified, Pending verification, Inactive, Closed account); Customer since; Email verified | Yes | — |
| 2 | Account manager | Facts | Current Sales or "Not assigned"; "Account manager history"; "No Sales assignment yet." | Yes | — |
| 3 | Customer value | Metric tiles | Lifetime order value ("Orders not cancelled"), Total paid ("Settled payments minus refunds"), Average order, Remaining to collect ("On active orders"), Last order | Yes | — |
| 4 | Contact & billing | Facts | "From the latest order:" Contact email, Contact phone, Recipient, Recipient phone, Shipping address, Billing address, Tax ID; "Contact details appear after the first order." | Yes | — |
| 5 | Current orders | List | Order, Product, Status, Value, Placed; "No order is in progress." | Yes | — |
| 6 | Order history | Table | 6 latest; "Showing the 6 latest. See all orders in" the pipeline; cancelled orders show "Cancelled by the customer" and "Paid (simulated)"; "This customer has not placed an order." | Yes | — |
| 7 | Designs | Gallery | Saved or delivered designs (Customer uploaded, Customer provided, Dony design, Dony technical adjustment); opening one shows Front / Back, Material, Colour, Print method, Artwork placements (a vector logo also offers "Download SVG", MFG-05 FR-023), Artwork files, Design request, "Orders using this design"; "This customer has no saved or delivered design." | Yes | Same visibility as the customer's own S25. |
| 8 | Design requests | List | Requests and status; "No design request." | Yes | — |
| 9 | Payments | Table | Deposit, Balance, Design fee, Refund; Paid; "Showing the 10 latest payments and refunds."; "No payment yet." | Yes | Simulated payments. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Forbidden / not in scope | "You cannot access customers." | Wrong role, or a Sales without a current assignment |
| Error | "Customers are temporarily unavailable." | Read failure |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Breadcrumb "Customers" | Activate | Back to the list | S55 |
| 2 | Order link | Activate | Opens the pipeline, which opens the case | S27 / S28 → S54 |
| 3 | Design card | Activate | Opens the design detail overlay; "Close" / "Back" | S56 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Read-only. A Sales may open only customers currently assigned to them; Sales Admin may open all. | MFG-08 FR-010 |
| SR-004 | Totals use settled payments minus settled refunds; a signed contract total replaces the checkout total. | MFG-07 |

### Acceptance scenarios

1. A Sales opening a customer assigned to someone else sees "You cannot access customers."
2. A customer with no orders shows "Contact details appear after the first order."

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-08/FR-010 | Read-only customer profile. |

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
