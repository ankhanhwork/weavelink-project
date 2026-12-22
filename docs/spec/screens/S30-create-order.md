# Screen Spec: S30 Create Order

| Field | Value |
|---|---|
| Screen ID | `S30` |
| Screen name | Create Order |
| Actor | Customer (signed in) |
| Priority | Must (MVP) |
| Belongs to module | [MFG-06](../specs/spec-MFG-06.md); batch eligibility from [MFG-10](../specs/spec-MFG-10.md) |
| Route | `/orders/new?design_id={id}[&quote_id={id}]`; sample revision of a placed order: `/orders/new?design_id={id}&order_id={id}`. Without a Customer session the page redirects to `/login?return_to=…`; an invalid design id returns 404. |
| Mockup image | `img/S30-01-create-order.png` |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). |


## 1. Purpose

**Shown when:** The Customer chooses "Order this design" on a saved or delivered design (S25, S26) or returns from the summary to edit. The Customer sets the design options, buyer, quantities, contract details, contact and delivery, then asks for a server-calculated quote. No order or payment is created here.

**The user leaves this screen when:** "Get quote" succeeds (to [S31](S31-production-option.md) when the quote can join a batch, otherwise [S33](S33-order-summary.md)), or they choose "Choose another design" (S25), "Edit design" (S20) or "My orders" (S34).

## 2. Mockup

![S30 create-order mockup](img/S30-01-create-order.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header | Heading | "Create your made-to-order order"; "Set quantities and details, then see your price. Fields marked * are required." | Yes | — |
| 2 | 1 Your design | Section | Front, back and logo files saved with the order (each replaceable); Fabric, Fabric colour, Print method, Print side (Front, Back, Both), prefilled from the design; "Edit design", "Choose another design"; note "These files are saved with your order. Editing the design in My designs later does not change the order." | Yes | "This colour is not offered on the selected fabric…"; "This print method does not work with the selected fabric and colour…"; "This product does not offer that print method on the selected side…"; "This saved design can no longer be ordered. Choose a current saved design." |
| 3 | 2 Who is this order for? * | Radio | "Company or organization" (Uniforms for your staff, `BusinessBuyer`) / "Individual" (For yourself, family or a group) | Yes | "Choose one." Changing it clears the other type's contract details. |
| 4 | 3 Sizes and quantities * | Steppers per size | "Size guide", "Split evenly across sizes", "Minimum {min} · Maximum {max}", "Total quantity" | Yes | Whole numbers; total from the product minimum (MOQ 10) to its maximum. "Add N more pieces to reach the minimum of {min}."; "The maximum is {max} pieces per order." with "Contact Dony for a quote". |
| 5 | Physical sample | Checkbox / note | Below 50 pieces: "Make a physical sample first" (optional; fee = 2 × the 10–49 price plus fabric and print surcharges and delivery, added to the contract total). From 50 pieces: "A free physical sample is required before production from 50 pieces, for every buyer." | Conditional | MFG-06 sample rules. |
| 6 | Large individual order | Note | "Dony Sales will contact you to confirm this large individual order." (Individual, over 99 pieces) | — | — |
| 7 | 4 Contract details | Fields | Company: Company name * (exact legal name), Tax ID *, Registered business address * (or "Same as the delivery address"), Signer's position *; signer name read-only from the profile ("Edit in your profile"). Individual: Full name * (as on the citizen ID), Contract address * ("same" ticked by default) | Yes | Legal name 1–200, tax ID 1–50, address 1–250, position 1–100 characters. "Filled in from your earlier details…" with "Clear and enter new details". |
| 8 | 5 Contact | Fields | Phone or Zalo * ("Dony calls this number to confirm your sample and order."), Email * (prefilled) | Yes | Phone 8–15 digits, optional leading +; email up to 254 characters. |
| 9 | 6 Delivery in Vietnam | Fields | Province or city *, Ward or commune * ("Choose a province first"; search without accents), House number and street *; "I will receive the goods" (untick to enter Recipient name * and Recipient phone *) | Yes | Province and ward from the 34-province list; street 1–250 ("Shorten the street address."). |
| 10 | Your quote | Sticky panel | Product, quantities, "Dony calculates the price from your product, design options and quantity.", "Calculating…", "No order or payment is created until you review and submit the quote."; "Get quote" | Yes | Shows "Some details are missing or invalid. Check the highlighted fields." and moves focus to the first problem. |
| 11 | Sample revision mode | Variant | With `order_id`: "Request a revised sample quote"; "The quantities, buyer and delivery details of your order stay the same. Only the design changes." Buyer, quantity and delivery are read-only. | — | "Save a changed design before requesting its replacement sample quote."; "A revision quote is already pending. Open that quote from your order." |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading saved design and current catalog rules…" | First read |
| Uploading | "Uploading…", "Creating the front and back images…" | File replace |
| Quote failed | "We couldn't calculate your quote. Please try again." with "Try again" | Server error |
| Rate limited | "Too many requests. Please wait a moment and try again." | 429 |
| Session expired | "Your session has ended. Please sign in again." | 401 |
| Blocked by service fee | "This design's service fee is on another order that has not started production yet. Finish or cancel that order first." | Server rule |
| Unavailable | "Order unavailable." | Design not orderable |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Get quote | Activate | Server prices the quote (volume tier, surcharges, shipping, tax, design fee, sample fee) | S31 if batch-eligible (10–299 pieces on a batch-enabled product), else S33 |
| 2 | Edit design | Activate | Opens the design editor with this design | S20 |
| 3 | Choose another design | Activate | Back to My designs | S25 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | The server derives the customer, price and totals; the client never sends them. | MFG-06 FR-002 |
| SR-004 | Buyer types are Business Buyer and Individual only. Tax ID and signer position are asked only for a company. The citizen ID is asked on S33. | MFG-06 |
| SR-005 | Delivery is in Vietnam only; the server still checks country `VN`. | MFG-06 |

### Acceptance scenarios

1. A total below 10 pieces keeps "Get quote" usable but marks the quantity error and focuses it.
2. A 30-piece quote for a batch-enabled product goes to S31; a 400-piece quote goes to S33.
3. Switching from Company to Individual clears tax ID and signer position and keeps quantities and delivery.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-06/FR-001, FR-002 | Order form and server quote. |
| MFG-10 | Routes batch-eligible quotes to S31. |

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
