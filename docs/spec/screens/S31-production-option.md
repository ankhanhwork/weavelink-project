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
| Status | Synced with the website 2026-12-22 (spec-sync step 2). The page is active again: it is the batch choice step of MFG-10 v5.1. Updated 2026-12-22 by Claude (spec sync 2, for Long): checkout header and price summary, new wording, availability check; spec sync 3 (code at `4a17a2ec`, 2026-12-22): policy `batch-2026-12-22.1` without sample deadlines. Owner answers 2026-12-22 applied (C-42). |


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
| 3 | When do you need the garments? | Date | "Enter your date to see which batches can deliver in time." Changing the date clears the listed batches, selects Order alone and shows "Checking availability…" until the new options load. | For joining | From tomorrow. Batches whose estimated delivery is later are not offered. |
| 4 | Order alone | Radio card | Quote total; "Production starts right after your deposit." | Default | — |
| 5 | Batch options | Radio cards | "Join Batch {target}" ("{ready} ready · {reserved} waiting · target {target}") or "Start a new Batch {target}" ("New batch · target {target}"); price (batch merchandise subtotal + shipping, tax, design fee and sample fee); "You save {amount}" when the batch subtotal is below the order-alone subtotal; "Closing date · {date}"; "Estimated delivery · {date}" | No | Only batches whose target is above the order quantity (Batch 50: 10–49, Batch 100: 10–99, Batch 300: 10–299). "No batch can deliver by this date. Order alone, or choose a later date." |
| 6 | Batch policy | Scroll panel + checkbox | "Batch policy"; "Please read the full policy before you join. Version batch-2026-12-22.2."; nine sections from `batchPolicySections` with figures from the live batch settings; "I have read and agree to the Batch policy." | When joining | "Tick “I have read and agree” to join." |
| 7 | Your quote | Side panel | Shared checkout price summary: "Your quote", product name, Total quantity, Price per garment (when it divides evenly), Merchandise subtotal, Flexible discount, Shipping, Tax, Design service fee, Sample fee (when a sample applies), Total, "Quote expires {date time}". With a batch picked, the subtotal and total are the batch figures. Below: the chosen option name and "Continue" / "Join batch and continue" | Yes | Disabled while saving, while availability is being checked, or until the policy is accepted. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading…" | Quote and batch options load |
| Checking availability | "Checking availability…"; no batch listed; continue disabled | Needed-by date changed, options reloading |
| No batch fits | "No batch can deliver by this date. Order alone, or choose a later date." | Options loaded with none fitting the date |
| Save failed | "Could not save your choice." | Server error |
| Quote missing | "Could not load the quote." | Invalid or expired quote |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Continue / Join batch and continue | Activate | Saves the production choice on the quote (idempotent) | S33 |
| 2 | My orders | Activate | Navigate | S34 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Joining a batch is a free registration; the contract and the 50% deposit follow after the batch closes. | MFG-10 |
| SR-004 | Joining requires the accepted policy version (`batch-2026-12-22.2`) and a needed-by date. | MFG-10 US-1.5 |

### Acceptance scenarios

1. A needed-by date earlier than every batch's estimated delivery shows only Order alone.
2. "Join batch and continue" is disabled until the policy is ticked.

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
