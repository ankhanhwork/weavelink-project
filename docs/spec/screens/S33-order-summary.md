# Screen Spec: S33 Order Summary

| Field | Value |
|---|---|
| Screen ID | `S33` |
| Screen name | Order Summary |
| Actor | Customer (signed in) |
| Priority | Must (MVP) |
| Belongs to module | [MFG-06](../specs/spec-MFG-06.md) |
| Route | `/orders/summary?quote_id={id}` |
| Mockup image | `img/S33-01-order-summary.png` |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Updated 2026-12-22 by Claude (spec sync 2, for Long): checkout layout, quote panel, next steps without a digital approval, logo print check, Dony-priced quotes. spec sync 3 (code at `4a17a2ec`, 2026-12-22): sleeve images, size order. |


## 1. Purpose

**Shown when:** After [S30](S30-create-order.md) (or [S31](S31-production-option.md) for a batch-eligible quote), or after "Order at this price" on My quote requests (a Dony-priced quote, MFG-06 BR-024). The Customer reviews the server-calculated quote and places the order. For a sample revision the page is "Revised Sample Quote" and applies the new design to the existing order.

**The user leaves this screen when:** "Place order" succeeds (to the new order, [S35](S35-customer-order-detail.md)), they choose an "Edit …" link (back to S30), or "My orders" (S34).

## 2. Mockup

![S33 screen mockup](img/S33-01-order-summary.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | Breadcrumb "My orders / Order Summary", kicker "My account", "Order Summary"; "Check your design, contract and delivery details before placing your order." (revision: "Revised Sample Quote", "Review the server-calculated quote before applying the new design to this order.") | Yes | — |
| 2 | 1 {Product name} | Section | Front and back images (for a design delivered by Dony, the delivered mockup images) and, when a polo design prints on a sleeve, left and right sleeve images; Fabric, Fabric colour, Print method, Print side; Quantities (sizes from smallest to largest); Physical sample (None, Requested, Required); Production terms ("Standard: 7 calendar days from verified deposit", the batch line "Batch {target} · Free registration. Delivery is an estimate until the batch closes.", or legacy flexible terms) | Yes | — |
| 3 | 2 Information printed in the contract | Facts | Buyer; Company name / Full name; Tax ID; Registered business address / Contract address; Contract signer; Phone or Zalo; Email; "Edit contract details" | Yes | — |
| 4 | Citizen ID number (CCCD) * | Input | Individual only; "12 digits, used only in your contract. No photo is needed." | Yes (Individual) | "Enter the 12 digits on your citizen ID card." Sent only with Place order; never prefilled or stored on the quote. |
| 5 | 3 Delivery | Facts | Recipient ("(you)" when it is the buyer), Recipient phone, Delivery address; "Edit delivery details" | Yes | — |
| 6 | Your quote | Sticky panel | Product name; Total quantity; Price per garment (when the subtotal divides evenly); Merchandise subtotal, Flexible discount, Shipping, Tax, Design service fee, Sample fee ("Free" or the amount; omitted when there is no sample), Total; "Quote expires {date time}" | Yes | Server values only. A Dony-priced quote shows the Dony total. |
| 7 | What happens next | Ordered list | "Receive and approve sample" (only with a sample), then "Sign the contract" and "Pay the deposit" (batch: "When the batch closes, sign the contract and pay the deposit"). There is no digital-approval step (MFG-06 BR-001). | Yes | — |
| 8 | Place order / Accept revised quote | Submit | "Submitting…"; "Edit order details" | Yes | Idempotency-Key. A stale quote shows "Refresh quote". |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading your server quote…" | Read pending |
| Stale quote | "Refresh quote" | `QUOTE_STALE` (prices or rules changed) |
| Submit failed | "Could not submit order." | Server error |
| Logo too small | "LOW_RESOLUTION_LOGO: A logo is too small for its print size. It needs to be at least {n} pixels wide. Edit the design to replace it." | A Customer-uploaded logo below 150 dpi at its print size (MFG-06 BR-025) |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Place order | Activate | Checks the Customer's logos (BR-025), then creates the order with the digital approval already recorded: `DigitalDesignApproved`, or `PendingContract` when there is no sample; the lead gets an order card on the pipeline | S35 |
| 2 | Edit links | Activate | Back to the form with the quote | S30 |
| 3 | My orders | Activate | Navigate | S34 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | The order uses the quote's server prices, design files and address as snapshots. | MFG-06 |
| SR-004 | The citizen ID is required only for an Individual and is exactly 12 digits (leading zeros kept). | MFG-06 FR-002 |
| SR-005 | Placing an order creates no payment. Payments are simulated later on S40. | MFG-07 |

### Acceptance scenarios

1. An Individual without a 12-digit citizen ID cannot place the order.
2. A quote whose prices changed asks the Customer to refresh before placing.
3. A 20-piece order without a sample is created at `PendingContract`; a 60-piece order at `DigitalDesignApproved`.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-06/FR-002, FR-003 | Quote review and order creation. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No unresolved screen behavior questions remain; routes, fields, permissions, and defaults are resolved in this specification and its linked module requirements. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, forbidden, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
- [x] No unresolved screen-level decisions remain.
