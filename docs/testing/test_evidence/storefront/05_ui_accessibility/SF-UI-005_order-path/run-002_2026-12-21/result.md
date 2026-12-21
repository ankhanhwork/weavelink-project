# SF-UI-005 · run-002 · Order path, orders, contract and payment pages

- Cycle / application / test type / method: Cycle 4 / Storefront / Retest (test tool corrected) / 05_ui_accessibility
- Requirement and case revision: [S30](../../../../../../spec/screens/S30-create-order.md), [S31](../../../../../../spec/screens/S31-production-option.md), [S32](../../../../../../spec/screens/S32-production-terms.md), [S33](../../../../../../spec/screens/S33-order-summary.md), [S34](../../../../../../spec/screens/S34-customer-orders.md), [S35](../../../../../../spec/screens/S35-customer-order-detail.md), [S38](../../../../../../spec/screens/S38-customer-contract.md), [S40](../../../../../../spec/screens/S40-order-payment.md); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 01:46 to 02:10 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/storefront-customer-checks.mjs](../../../../../../../tests/ui/storefront-customer-checks.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA); macOS
- Dataset / role: demo Customer (`DEMO_CUSTOMER_EMAIL`), 1440 × 900 and 360 × 800
- Preconditions and fixture aliases: Design `3f8e5e4a-…`; one synthetic quote `44109c1c-…` created for this case through the app (50 garments, no order; it expires by itself); existing orders SO-2026-0122 (Awaiting digital approval, made by another member), SO-2026-0117 (Cancelled, with contracts; S38 is part of S35) and SO-2026-0059 (Cancelled, with a payment; S40 deposit page)
- Command or manual procedure: `node tests/ui/storefront-customer-checks.mjs quote <design>`, then `node tools/ui_scan.mjs --app storefront --role customer --out <this folder>` on `/orders/new`, `/orders/merge`, `/orders/merge/terms`, `/orders/summary`, `/orders`, the two order pages and the deposit page, then the `forms` check (empty order form)
- Previous run / bug / fix reference: run-001 (tool limitation)
- Outcome and reason: **FAIL**. No sideways scroll, contrast passes, every control is reachable with visible focus, and the order form reports an empty submit well (fields marked invalid, a summary message, focus on the first problem). But the "Edit order details" link on S33 is below the 24 px target (BUG-32), the S35 progress steps scroll sideways at 360 px without keyboard access (BUG-33), the floating buttons also cover "Approve digital design" on S35 (BUG-29), and BUG-25 applies

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Pages load at both widths without horizontal scroll | All 200, loaded, no page-level horizontal scroll | [scan.json](scan.json) |
| 2 | Screens show their contract elements | S30: design files, fabric, colour, print method and side, buyer type, sizes with the 10–499 limit, sample option, contract details, contact, delivery. S31 and S32: production choice and its terms. S33: quote lines, total, expiry, contract and delivery details with edit links, Place order. S35: status, steps, next action, design files, order details, payment schedule, activity, totals, production terms, cancel. S40: deposit summary | [S31](02_orders-merge-quote-id-44109c1c-95ef-45c8-b6b9-5f7f7b1809c0-d_1440.jpg), [S32](03_orders-merge-terms-quote-id-44109c1c-95ef-45c8-b6b9-5f7f7b18_1440.jpg), [S40](08_orders-76ee930a-556c-437a-a475-66ff94a0d3df-payment-purpose-_1440.jpg) |
| 3 | Pointer targets at least 24 px | **Mismatch:** S33 "Edit order details" link (`.order-back`) is smaller (scanner `target-size`, serious) (BUG-32) | [scan.json](scan.json) |
| 4 | Scrolling regions usable by keyboard | **Mismatch:** S35 at 360 px, the order steps (`.order-stepper`) scroll sideways but cannot be reached or scrolled with the keyboard; later steps stay hidden (scanner `scrollable-region-focusable`, serious) (BUG-33) | [scan.json](scan.json) |
| 5 | The main action is fully usable at 360 px | **Mismatch:** on S35 the floating AI button covers the right end of "Approve digital design" and the call and Zalo buttons cover the design files (same cause as BUG-29) | screenshot outside Git (personal data) |
| 6 | Empty order form submit: errors at the fields, announced, focus on the first | Ten fields marked `aria-invalid` (sizes, company, tax ID, signer position, phone, email, address), an alert "Some details are missing or invalid. Check the highlighted fields.", a quantity message "Add 10 more pieces to reach the minimum of 10", focus on the first size field. No quote created | This file |
| 7 | Every control reachable by Tab with a visible focus change | 13 to 67 controls per page, full cycle, all with a visible change | [scan.json](scan.json) |

Screenshots of S30, S33, S34, S35 (both orders) are kept outside Git: they show the demo account's name, phone, a test tax ID and photos of printed documents.

## Cleanup and final data checks

One synthetic quote (`44109c1c-…`, 50 garments, 6,980,000 VND) was created and left to expire (21/12/2026 01:39); no order was placed. The empty order form created nothing.

## Limits, service usage and follow-up

- Contract signing, payment and approval actions were not pressed. SO-2026-0122 belongs to another member's test and was only read.
- Privacy: the shared demo Customer account holds a person's name and phone number in its profile and last order details, and its saved design files are photos of printed documents. These may be real. Screenshots that show them (listed above) are kept outside Git under `.local/ui-raw/`; `scan.json` files contain none of them. Raised with the lead in the QA tracker.
- No n8n, Vercel, email or paid calls.
