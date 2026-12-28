# Screen Spec: S31 Production Option


| Field | Value |
|---|---|
| Screen ID | `S31` |
| Screen name | Production Option |
| Actor | Customer (signed in) |
| Priority | Should |
| Belongs to module | [MFG-10](../specs/spec-MFG-10.md) (Batch v5.1), [MFG-06](../specs/spec-MFG-06.md) |
| Route | `/orders/merge?quote_id={id}[&design_id={id}]`; `quote_id` is required (404 otherwise); without a session the page redirects to `/login?return_to=…` |
| Mockup image | `img/S31-01-production-option.png` |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). The page is active again: it is the batch choice step of MFG-10 v5.1. Updated 2026-12-22 by Claude (spec sync 2, for Long): checkout header and price summary, new wording, availability check; spec sync 3 (code at `4a17a2ec`, 2026-12-22): policy `batch-2026-12-22.1` without sample deadlines. Owner answers 2026-12-22 applied (C-42). Updated 2026-12-27 (owner changes on `dev-nhm-order-mode-options`): needed-by date required for every choice, numbered choices with an always-visible open-batch list, policy dialog. |


## 1. Purpose

**Shown when:** "Get quote" on [S30](S30-create-order.md) returns a batch-eligible quote (10–299 pieces of a product Dony has enabled for batches). The Customer chooses to order alone or to join a batch.

**The user leaves this screen when:** They continue to [S33](S33-order-summary.md), or choose "My orders" in the breadcrumb. A quote that is not batch-eligible goes straight to S33.

## 2. Mockup

![S31 screen mockup](img/S31-01-production-option.png)

The image shows the retired v4 merge choice and is out of date; written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Checkout header | Heading | Shared checkout header: breadcrumb "My orders / Quotation", kicker "My account", heading "Quotation", subtitle "Order alone or join a batch" | Yes | — |
| 2 | Explanation | Text | "Save by sharing a production run with orders using the same garment, fabric and colour. Your print stays unique. Joining is free. You sign and pay the deposit after the batch closes. Until then, delivery dates are estimates." | Yes | — |
| 3 | Needed by | Date (`dd/mm/yyyy`, typed or picked) | Above the three choices; applies to all of them; prefilled from S30. | Yes | At least 8 days ahead, or 12 when a sample is made first: "The earliest date you can choose is {date}. Need it sooner? Contact Dony directly." Choosing an option without a date marks the field red. |
| 4 | 1 · Order alone | Selectable card | Quote total; "Production starts right after your deposit."; "Estimated delivery · {earliest date}" | No preselection | Pressing the selected card again clears it. |
| 5 | 2 · Start a new batch | Selectable card, then target cards | One card per eligible target: price (batch merchandise subtotal + shipping, tax, design fee and sample fee), "You save {amount}", "Closing date" and "Estimated delivery" (blank and not selectable until the date is entered). Offered even when a batch with the same target is open. | No | Only targets above the order quantity and within capacity (Batch 50: 10–49, Batch 100: 10–99, Batch 300: 10–299). |
| 5a | 3 · Join an opening batch | List, always visible | One row per open batch of the same product, fabric and colour: Batch, Price, You save, Joined ("{garments}/{target}", "{n} awaiting sample"), Closes, Delivery. Sorted by the nearest closing date; "Closes from" and "to" date filters. Only batches that deliver by the needed-by date. | No | "No batch matches these dates." / "No open batch right now. Start a new batch or order alone." |
| 6 | Batch policy | Dialog | "Batch policy", "Last updated {date}", the sections from `batchPolicySections` with figures from the live batch settings; **Decline** and **Accept**. Opened by "Read the Batch policy" once a batch is chosen. | When joining or starting a batch | Accept is disabled until the text is scrolled to the end. Changing the choice requires accepting again. |
| 7 | Your quote | Side panel | Shared checkout price summary: "Your quote", product name, Total quantity, Price per garment (when it divides evenly), Merchandise subtotal, Flexible discount, Shipping, Tax, Design service fee, Sample fee (when a sample applies), Total, "Quote expires {date time}". With a batch picked, the subtotal and total are the batch figures. Below: the chosen option name, "Policy accepted · View" after acceptance, and "Continue" / "Read the Batch policy" / "Start batch and continue" / "Join batch and continue" | Yes | Disabled while saving, while availability is being checked, without a needed-by date or with a too-early one, and until an option (and a batch) is chosen. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading…" | Quote and batch options load |
| Checking availability | "Checking availability…"; continue disabled for a batch | A batch is chosen and its options are reloading for the date |
| No batch fits | "No batch matches these dates." | No open batch delivers by the date or matches the filters |
| Save failed | "Could not save your choice." | Server error |
| Quote missing | "Could not load the quote." | Invalid or expired quote |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Continue / Start batch and continue / Join batch and continue | Activate | Saves the production choice on the quote (idempotent) | S33 |
| 2 | My orders | Activate | Navigate | S34 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Joining a batch is a free registration; the contract and the 50% deposit follow after the batch closes. | MFG-10 |
| SR-004 | Joining requires the accepted policy version (`batch-2026-12-29.1`) and a needed-by date. The server refuses a batch needed-by date earlier than 8 days ahead (12 with a sample). | MFG-10 US-1.5 |
| SR-005 | The needed-by date comes from S30, can be changed here, and is saved on the order. A quote that cannot join a batch keeps the S30 date. | Owner decision 2026-12-27 |

### Acceptance scenarios

1. Without a needed-by date no option can be completed, and a date before the earliest one disables the continue button.
2. A chosen batch opens the policy first; "Join batch and continue" appears only after Accept, which is enabled at the end of the text.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-10 (batch registration) | Order alone vs join a batch, policy acceptance. |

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
