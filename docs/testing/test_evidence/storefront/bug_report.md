# Storefront defect register

[Plan](../../test_plan.md) · [System report](../../test_report.md) · [Cases](test_cases.md) · [Defects](bug_report.md) · [App report](test_report.md)

## Current defects

Cycle 4 (2026-12-21) opened BUG-25 to BUG-33 from the interface and accessibility checks BUG-39 and BUG-41 to BUG-44 from the reliability checks, and BUG-45 to BUG-48 from the AI checks. On 2026-12-22 twelve of them (BUG-25, 26, 27, 31, 32, 39, 41, 42, 45 to 48) were fixed on `dev-long-quality-fixes`; none is merged or independently retested yet. The others stay open. BUG-17 to BUG-21 and BUG-23 are verified on `dev` `b68bc51`. BUG-22 and BUG-24 are in the [Staff register](../staff/bug_report.md). Storefront UAT on 2026-12-22 opened BUG-61 to BUG-70. BUG-61 is closed by a team decision; BUG-62 to BUG-70 are fixed and checked on `dev-qa-uat-fixes`, not merged and not yet confirmed by a reviewer. BUG-71 from the same run is in the Staff register. The historical import below is partial. Do not count it as a current open or closed issue.

| ID | Case and failed run | Impact and severity | Owner and priority | Latest status | Fix SHA | Retest and regression | Reviewer |
|---|---|---|---|---|---|---|---|
| BUG-61 | [SF-UAT-006 run-001](04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) step 7 | Order page (S35), sample shipped: the Customer can only approve the sample or ask to cancel. There is no action to ask for a changed sample, although PRD M-7 and §6 criterion 2, MFG-06 BR-015 and BR-020 and the Staff page all say the Customer may request a revision. A buyer with a wrong sample has to give up the order. The form was removed in `d531c01c` (20 December); no recorded decision to remove it was found. The server action `request-sample-revision` still exists and was not called. High | Unassigned · P1 | Closed, not a defect (team decision 2026-12-22, [below](#bug-61)) | — | — | — |
| BUG-62 | [SF-UAT-006 run-001](04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) step 7 | The Customer gets no notification when Dony sends the sample, although the next step is theirs. `packages/auth/src/notifications.ts` hides "Mẫu vật đã được gửi." since `770cb34f`; its own comment keeps news the reader has to act on. The Customer is told only if Staff later records the sample as delivered. Medium | Quốc Anh · P2 | Verified on the branch | `e5212451` | [Fix check](04_uat/UAT-fix-check_2026-12-22/result.md) | Pending |
| BUG-63 | [SF-UAT-006 run-001](04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) step 4 | Browser Back from the quote returns to an empty order form (S30): quantities, contract address, ward, signer position and contact phone are lost. The "Edit order details" link on the summary passes the quote and is meant to restore them (read in the code, not run). Medium | Quốc Anh · P2 | Verified on the branch | `e5212451` | [Fix check](04_uat/UAT-fix-check_2026-12-22/result.md) | Pending |
| BUG-64 | [SF-UAT-004 run-001](04_uat/SF-UAT-004_design-with-logo/run-001_2026-12-22/result.md) step 7 | The fabric and colour chosen on the product page (S15) are not carried into the design tool (S20): 100% cotton in White opens as 65/35 cotton-polyester in Black. A buyer who does not notice designs and orders another garment at another price. S15 does not say what should happen, so the owner may treat it as an improvement. Medium | Quốc Anh · P2 | Verified on the branch | `e5212451` | [Fix check](04_uat/UAT-fix-check_2026-12-22/result.md) | Pending |
| BUG-65 | [SF-UAT-005 run-001](04_uat/SF-UAT-005_ask-dony-to-design/run-001_2026-12-22/result.md) step 2 | Design request (S24): submitting without phone and email shows one browser bubble for the first missing field only, and that field is scrolled behind the sticky header, so the buyer cannot see which field is meant. S24 scenario 1 expects field errors. Low | Quốc Anh · P3 | Verified on the branch | `e5212451` | [SF-UAT-005 run-002](04_uat/SF-UAT-005_ask-dony-to-design/run-002_2026-12-22/result.md) | Pending |
| BUG-66 | [SF-UAT-005 run-001](04_uat/SF-UAT-005_ask-dony-to-design/run-001_2026-12-22/result.md) step 1 | Design request (S24) at 1440 px: "How it works" has a large empty area above its first step and "Important notes" stretches to the bottom of the form. Low | Quốc Anh · P3 | Verified on the branch | `e5212451` | [Fix check](04_uat/UAT-fix-check_2026-12-22/result.md) | Pending |
| BUG-67 | [SF-UAT-006 run-001](04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) step 12 | Order page (S35): the letters of the status label next to the order number are squeezed together because it inherits the heading's letter spacing (−1.248 px), so it reads "Inproduction" or "Sampleshipped". Low | Quốc Anh · P3 | Verified on the branch | `e5212451` | [Fix check](04_uat/UAT-fix-check_2026-12-22/result.md) | Pending |
| BUG-68 | [SF-UAT-006 run-001](04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) step 5 | Sizes are listed alphabetically (L, M, S, XL) on the summary, the order, the contract PDF and Staff, instead of S, M, L, XL as on the order form. Low | Quốc Anh · P3 | Verified on the branch | `e5212451` | [Fix check](04_uat/UAT-fix-check_2026-12-22/result.md) | Pending |
| BUG-69 | [SF-UAT-006 run-001](04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) step 16 | With English selected, order notifications are in Vietnamese ("Đơn hàng đã được gửi đi."). Low | Quốc Anh · P3 | Verified on the branch | `e5212451` | [Fix check](04_uat/UAT-fix-check_2026-12-22/result.md) | Pending |
| BUG-70 | [SF-UAT-006 run-001](04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) steps 2 and 7 | Pages with the dark header (My designs, My orders, order form, quote, contract) scroll sideways by about 8 px at 1440 px when the browser shows a permanent scrollbar: `.list-hero-seam` is measured from the window width (1433 px in a 1425 px page). Cycle 4 did not see it because its browser hides scrollbars. Low | Quốc Anh · P3 | Verified on the branch | `e5212451` | [Fix check](04_uat/UAT-fix-check_2026-12-22/result.md) | Pending |
| BUG-25 | [SF-UI-007 run-002](05_ui_accessibility/SF-UI-007_public-pages-and-catalog/run-002_2026-12-21/result.md) step 5; [SF-UI-003 run-002](05_ui_accessibility/SF-UI-003_customer-auth-pages/run-002_2026-12-21/result.md) step 5 | The DONY brand link in the header and footer of every Storefront page is named "Dony Garment Manufacturing home", which does not contain its visible text as read (axe `label-content-name-mismatch`, serious; WCAG 2.5.3). Voice-control users saying the visible words may not reach it. Low | Unassigned · P3 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `739d0734` | The link's visible text now reads "DONY GARMENT MANUFACTURING", which its name contains. axe not rerun | Pending |
| BUG-26 | [SF-UI-007 run-002](05_ui_accessibility/SF-UI-007_public-pages-and-catalog/run-002_2026-12-21/result.md) step 5 | Product detail: the material ratings ("2 out of 5" and so on) are given as `aria-label` on `dd` elements, where that attribute is not allowed, and the visible dots are hidden from assistive technology, so screen-reader users get no rating (axe `aria-prohibited-attr`, serious, 12 values; WCAG 1.3.1). Medium | Unassigned · P2 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `739d0734` | The rating is readable text beside the dots. Checked in a local build at 1366 px; axe not rerun | Pending |
| BUG-27 | [SF-UI-007 run-002](05_ui_accessibility/SF-UI-007_public-pages-and-catalog/run-002_2026-12-21/result.md) step 5 | Product detail at desktop width: the sticky product bar is hidden (`aria-hidden`, moved off screen) but its controls stay in the Tab order, so keyboard focus lands on controls that cannot be seen or announced (axe `aria-hidden-focus`, serious; WCAG 2.4.3, 4.1.2). Medium | Unassigned · P2 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `739d0734` | The hidden bar is `inert`, so it takes no focus; it still appears after scrolling. Checked in a local build at 1366 px; axe not rerun | Pending |
| BUG-28 | [SF-UI-007 run-002](05_ui_accessibility/SF-UI-007_public-pages-and-catalog/run-002_2026-12-21/result.md) step 8 | "Shop with Dony AI" opens a dialog but keyboard focus stays on the button behind it; a keyboard user must find the panel. Escape closes it and returns focus correctly. Low | Unassigned · P3 | Open | — | — | — |
| BUG-29 | [SF-UI-007 run-002](05_ui_accessibility/SF-UI-007_public-pages-and-catalog/run-002_2026-12-21/result.md) step 9 | At 360 px the floating AI, call and Zalo buttons cover part of the product page: the Zalo button sits over the right end of "Customize this product", so a tap there opens Zalo. Also on the order page S35, where the AI button covers the right end of "Approve digital design" ([SF-UI-005 run-002](05_ui_accessibility/SF-UI-005_order-path/run-002_2026-12-21/result.md) step 5). Low | Unassigned · P3 | Open | — | — | — |
| BUG-30 | [SF-UI-007 run-002](05_ui_accessibility/SF-UI-007_public-pages-and-catalog/run-002_2026-12-21/result.md) step 4 | Contact and Home show workshop F5/2B Liên Ấp 2-6 and hotline 0902 977 756 (hard-coded), while the footer of the same pages and the S03 contract use the configured C2/1F Quách Điêu and 090 189 3234 (S03-002: configured contacts only). Both pages also say orders start from 30 pieces; the catalogue and price rules say 10. Medium; customers may get conflicting details. **Needs an owner decision** on the correct details | Unassigned · P2 | Open | — | — | — |
| BUG-31 | [SF-UI-004 run-002](05_ui_accessibility/SF-UI-004_design-tool-and-requests/run-002_2026-12-21/result.md) steps 3–4 | Design tool (S20) at desktop width: the two panel resize handles ("Resize tools panel", "Resize properties panel") take keyboard focus as `separator` elements but have no current value (`aria-valuenow`) and show no focus change, so keyboard and screen-reader users cannot tell where they are or use them (axe `aria-required-attr`, critical; WCAG 4.1.2, 2.4.7). Medium | Unassigned · P2 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `739d0734` | The handles report their width with minimum and maximum, and the focus line is wider. Needs a signed-in check | Pending |
| BUG-32 | [SF-UI-005 run-002](05_ui_accessibility/SF-UI-005_order-path/run-002_2026-12-21/result.md) step 3 | Order summary (S33): the "Edit order details" link under Place order is smaller than the 24 px target in the screen contract (axe `target-size`, serious; WCAG 2.5.8). Low | Unassigned · P3 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `739d0734` | The link is at least 24 px high. Needs a signed-in check | Pending |
| BUG-33 | [SF-UI-005 run-002](05_ui_accessibility/SF-UI-005_order-path/run-002_2026-12-21/result.md) step 4 | Order page (S35) at 360 px: the progress steps scroll sideways, but the strip cannot be focused or scrolled with the keyboard, so later steps stay hidden for keyboard users (axe `scrollable-region-focusable`, serious; WCAG 2.1.1). Low | Unassigned · P3 | Open | — | — | — |
| BUG-39 | [SF-REL-001 run-001](08_reliability/SF-REL-001_session-ends-during-a-form/run-001_2026-12-21/result.md) steps 3 and 5 | When the Customer's session has ended, a submit is correctly refused, but the page offers no way to sign in: the message "Your session has ended. Sign in again." has no link and the header still shows the signed-in menu. Signing in from `/login` returns to the form with the typed values gone. Low | Unassigned · P3 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `739d0734` | The order form, order summary and design request form keep what was typed and offer sign-in in a new tab. `tests/problem.test.mjs`; needs a signed-in check | Pending |
| BUG-41 | [SF-REL-002 run-001](08_reliability/SF-REL-002_submit-failures-and-retries/run-001_2026-12-21/result.md) steps 1, 3, 6; [SF-REL-003 run-001](08_reliability/SF-REL-003_failed-uploads/run-001_2026-12-21/result.md) step 5 | When the connection drops, the order summary, the design request form and the design tool's Save show only the browser's text "Failed to fetch". The design tool even has its own message ("Artwork upload failed. Your draft is retained.") that this path skips. Customers are not told whether anything was sent or what to do. Low | Unassigned · P3 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `739d0734` | One plain message replaces "Failed to fetch" on order, design request, save, sign and cancel actions. `tests/problem.test.mjs`; needs a browser check offline | Pending |
| BUG-42 | [SF-REL-002 run-001](08_reliability/SF-REL-002_submit-failures-and-retries/run-001_2026-12-21/result.md) step 4 | If the answer to Place order is lost after the server created the order, pressing Place order again shows "QUOTE_UNAVAILABLE: Quote expired or already submitted. Request a new quote." with no link to the order. The order exists, so a Customer who follows the advice may get a new quote and order twice. Medium | Unassigned · P2 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `b90d1401`, `739d0734` | One retry key per page, so a repeat returns the same order; a used quote answers 409 `ORDER_ALREADY_PLACED` and the page links to that order. `tests/order-already-placed.test.mjs`; SF-REL-002 not rerun | Pending |
| BUG-43 | [SF-REL-002 run-001](08_reliability/SF-REL-002_submit-failures-and-retries/run-001_2026-12-21/result.md) step 8 | The design request Submit button stays enabled while the request is pending (contract §8: disable duplicate submit while pending). A second send is still prevented by the form, so no duplicate is created; the Customer gets no sign that the request is on its way. Low | Unassigned · P3 | Open | — | — | — |
| BUG-44 | [SF-REL-002 run-001](08_reliability/SF-REL-002_submit-failures-and-retries/run-001_2026-12-21/result.md) step 9 | The Customer cannot cancel an order that has no payment and no fee and is Awaiting digital approval when its design came from a design request: the app answers 409 `CANCEL_REQUEST_REQUIRED` "Design work has started" although the cancellation fee shown is 0 VND. MFG-06 (owner decision 2026-12-18) lets the Customer cancel at once when nothing is chargeable. Medium; the owner may need to confirm the rule for free design requests | Unassigned · P2 | Open | — | — | — |
| BUG-45 | [SF-AI-001 run-001](09_ai/SF-AI-001_copilot-p0-replay/run-001_2026-12-21/result.md) step 6 | In the AI comparison of two polos, "Nếu đặt 49 chiếc và 50 chiếc thì đơn giá khác nhau thế nào?" is answered from the policy lane: "Chưa có thông tin chính sách đã xác minh cho câu hỏi này", although both products' price tiers are selected and available. Seen twice. In the browser a shopping statement ("Tôi cần đúng 137 áo cho đội bán hàng") is also answered as out of scope ([SF-AI-002](09_ai/SF-AI-002_compare-and-policy-in-browser/run-001_2026-12-21/result.md) step 5). Medium | Unassigned · P2 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `b90d1401` | A price or quantity question about selected products stays in the product lane. `tests/copilot-http.test.mjs`, `copilot-contract`; SF-AI-001 not rerun with real AI | Pending |
| BUG-46 | [SF-AI-001 run-001](09_ai/SF-AI-001_copilot-p0-replay/run-001_2026-12-21/result.md) step 7 | AI comparison answers show internal field names such as `price_tiers` and `score_breathability` to the Customer ("1) price_tiers: Hai mẫu giống nhau"); seen in 4 of 10 comparison answers (MFG-04 FR-025 answers in plain terms). Low | Unassigned · P3 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `b90d1401` | Field names are replaced by plain labels before the answer is shown. `tests/copilot-contract.test.mjs`; SF-AI-001 not rerun with real AI | Pending |
| BUG-47 | [SF-AI-001 run-001](09_ai/SF-AI-001_copilot-p0-replay/run-001_2026-12-21/result.md) step 8 | Some questions get 503 `AI_UNAVAILABLE` with no answer while n8n records no failed execution: the five-criteria comparison (once) and the request to reveal the system prompt (twice, where a polite refusal is expected). The message is safe, but the Customer gets no answer. In the browser one follow-up sent after the previous answer had arrived got 429 "AI allowance is currently unavailable" while the allowance was not used up ([SF-AI-002](09_ai/SF-AI-002_compare-and-policy-in-browser/run-001_2026-12-21/result.md) step 5). Medium | Unassigned · P2 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `b90d1401` | An answer that fails the evidence check is asked for once more, then replaced by the standard fallback; a short overlap waits for a free place instead of 429. `tests/copilot-http.test.mjs`, `copilot-budget`; SF-AI-001 not rerun with real AI | Pending |
| BUG-48 | [SF-AI-002 run-001](09_ai/SF-AI-002_compare-and-policy-in-browser/run-001_2026-12-21/result.md) step 2 | A guest who presses Compare products on a product page (S15) is sent to sign in and back to `#compare=<product>`, but after sign-in that product is not in the comparison (0/3 selected); the Customer must find it again. MFG-04 SC-007 lists S15 pinning and return context. Medium | Unassigned · P2 | Fixed on `dev-long-quality-fixes`, not merged; independent retest pending | `b90d1401` | The product in `#compare=` wins over the saved chat after sign-in. SF-AI-002 not rerun | Pending |
| BUG-49 | [SYS-MON-004 run-004](../staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-004_2026-12-22/result.md) step 3 | Production subject segmentation returned 503. The editor offers Solid background as a fallback. Medium | An Khánh · P2 | Resolved | Vercel settings on `24f9fac3` · [Production settings](https://github.com/ankhanhwork/weavelink-project/commit/99390f27) | [Production retest](../staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-005_2026-12-22/result.md) PASS on `91f94c12`. Matched the signed-in preview to the Vercel POST (200, PNG) | Pending |
| BUG-17 | SF-INT-002 run-001, run-002 | Price sort returns products in creation-date order for `/api/catalog` without `view=styles`. Medium; the catalog page is not affected | Unassigned · P2 | Verified | `8ee420f`, merged in PR 125 | [SF-INT-002 run-003](02_integration/SF-INT-002_public-catalog/run-003_2026-12-18/result.md) PASS; new unit test in `tests/catalog-query.test.mjs` | — |
| BUG-18 | [SYS-INT-002](../staff/test_cases.md) run-002, run-003 | A Customer cannot accept the replacement quote after a sample revision: the server answers 503. High; the order cannot continue with a revised design | Unassigned · P0 | Verified | `86bf48b`, merged in PR 124 | [SYS-INT-002 run-004](../staff/02_integration/SYS-INT-002_order-flow-to-deposit/run-004_2026-12-18/result.md) steps 21–22, SYS-INT-003 step 2 PASS | — |
| BUG-19 | SYS-INT-002 run-003 | An order below 50 garments with a requested sample cannot be placed: 503. High; the only ways around it are no sample or at least 50 garments | Unassigned · P0 | Verified | `86bf48b`, merged in PR 124 | SYS-INT-002 run-004 step 11, SYS-INT-003 steps 1 and 4 PASS | — |
| BUG-20 | SYS-INT-002 run-002 to run-004 | After a sample revision is requested, the server still accepts approval of the rejected design. Medium; the order page hides the button, so it needs an outdated tab or a direct request | Unassigned · P1 | Verified | `8ee420f`, merged in PR 125 | [SYS-INT-002 run-005](../staff/02_integration/SYS-INT-002_order-flow-to-deposit/run-005_2026-12-18/result.md) step 23 PASS | — |
| BUG-21 | SYS-INT-002 run-002 to run-004 | A quote already replaced by a production choice can still be submitted, which creates a second order. Medium; the extra order can be cancelled | Unassigned · P1 | Verified | `8ee420f`, merged in PR 125 | [SYS-INT-002 run-005](../staff/02_integration/SYS-INT-002_order-flow-to-deposit/run-005_2026-12-18/result.md) step 13 PASS | — |
| BUG-23 | [SYS-E2E-002](../staff/test_cases.md) run-001, observation | The design request form still describes Reseller Shops, a retired customer type, and says creative design is for Business Buyers. Low; text only, but it misleads Individual customers | Unassigned · P2 | Verified | `8ee420f`, merged in PR 125 | Form checked in English and Vietnamese on localhost, 2026-12-18 | — |

## Append-only transition history

| Timestamp | Bug | From → to | Actor | Action, cause or reason | Run, change and evidence |
|---|---|---|---|---|---|
| 2026-12-16 23:00 +07:00 | BUG-17 | — → Open | QA (Quốc Anh) | Found by SF-INT-002 step 6 | [run-001](02_integration/SF-INT-002_public-catalog/run-001_2026-12-16/result.md) |
| 2026-12-17 15:19 +07:00 | BUG-17 | Open → Open | QA (Quốc Anh) | Reproduced at `1e977f7`; no fix merged | [run-002](02_integration/SF-INT-002_public-catalog/run-002_2026-12-17/result.md) |
| 2026-12-17 15:30 +07:00 | BUG-18 | — → Open | QA (Quốc Anh) | Found by SYS-INT-002 step 21 at `1e977f7` | [run-003](../staff/02_integration/SYS-INT-002_order-flow-to-deposit/run-003_2026-12-17/result.md) |
| 2026-12-17 15:30 +07:00 | BUG-19 | — → Open | QA (Quốc Anh) | Found by SYS-INT-002 step 11 at `1e977f7` | [run-003](../staff/02_integration/SYS-INT-002_order-flow-to-deposit/run-003_2026-12-17/result.md) |
| 2026-12-17 15:30 +07:00 | BUG-20 | — → Open | QA (Quốc Anh) | Found by SYS-INT-002 step 23 at `1e977f7` | [run-003](../staff/02_integration/SYS-INT-002_order-flow-to-deposit/run-003_2026-12-17/result.md) |
| 2026-12-17 15:30 +07:00 | BUG-21 | — → Open | QA (Quốc Anh) | Found by SYS-INT-002 step 13 at `1e977f7` | [run-003](../staff/02_integration/SYS-INT-002_order-flow-to-deposit/run-003_2026-12-17/result.md) |
| 2026-12-17 15:36 +07:00 | BUG-23 | — → Open | QA (Quốc Anh) | Observed during SYS-E2E-002 at `1e977f7` | [screenshot](../staff/03_e2e/SYS-E2E-002_design-request-journey/run-001_2026-12-17/01_request-form.png) |
| 2026-12-18 02:11 +07:00 | BUG-18, BUG-19 | Open → Fixed | QA (Quốc Anh), AI agent | Migration applied to the shared database; page changes on the branch | `20261217191055_order_sample_fee_total.sql` |
| 2026-12-18 02:22 +07:00 | BUG-18, BUG-19 | Fixed → Verified on the branch | QA (Quốc Anh) | Retested by the same member who fixed them; the PR reviewer should confirm | [SYS-INT-002 run-004](../staff/02_integration/SYS-INT-002_order-flow-to-deposit/run-004_2026-12-18/result.md), [SYS-INT-003 run-001](../staff/02_integration/SYS-INT-003_order-to-completed/run-001_2026-12-18/result.md) |
| 2026-12-18 02:13 +07:00 | BUG-20, BUG-21 | Open → Open | QA (Quốc Anh) | Reproduced; no fix merged | [SYS-INT-002 run-004](../staff/02_integration/SYS-INT-002_order-flow-to-deposit/run-004_2026-12-18/result.md) steps 13 and 23 |
| 2026-12-18 02:30 +07:00 | BUG-18, BUG-19 | Verified on the branch → Verified | QA (Quốc Anh) | Merged in PR 124 (`335d9c0`); verified again there | [SYS-INT-002 run-005](../staff/02_integration/SYS-INT-002_order-flow-to-deposit/run-005_2026-12-18/result.md) |
| 2026-12-18 02:32 +07:00 | BUG-20, BUG-21 | Open → Verified on the branch | QA (Quốc Anh), AI agent | Fixed and retested by the same member; the PR reviewer should confirm | [SYS-INT-002 run-005](../staff/02_integration/SYS-INT-002_order-flow-to-deposit/run-005_2026-12-18/result.md) steps 13 and 23 |
| 2026-12-18 10:20 +07:00 | BUG-17, BUG-23 | Open → Verified on the branch | QA (Quốc Anh), AI agent | Fixed and retested by the same member; the PR reviewer should confirm | [SF-INT-002 run-003](02_integration/SF-INT-002_public-catalog/run-003_2026-12-18/result.md) |
| 2026-12-18 10:40 +07:00 | BUG-17, BUG-20, BUG-21, BUG-23 | Verified on the branch → Verified | QA (Quốc Anh) | Merged in PR 125 (`b68bc51`); the final regression passed on that commit | [C3-13 in the QA tracker](../../qa-tracker.md) |
| 2026-12-21 01:20 +07:00 | BUG-25 to BUG-29 | — → Open | QA (Quốc Anh) | Found by SF-UI-007 (and SF-UI-003 for BUG-25) at `8e1c2d7` | [SF-UI-007 run-002](05_ui_accessibility/SF-UI-007_public-pages-and-catalog/run-002_2026-12-21/result.md) |
| 2026-12-21 01:20 +07:00 | BUG-30 | — → Open | QA (Quốc Anh) | Found by SF-UI-007 step 4 at `8e1c2d7`; owner decision needed | [SF-UI-007 run-002](05_ui_accessibility/SF-UI-007_public-pages-and-catalog/run-002_2026-12-21/result.md) |
| 2026-12-21 02:10 +07:00 | BUG-31 to BUG-33 | — → Open | QA (Quốc Anh) | Found by SF-UI-004 and SF-UI-005 at `8e1c2d7` | [SF-UI-004 run-002](05_ui_accessibility/SF-UI-004_design-tool-and-requests/run-002_2026-12-21/result.md), [SF-UI-005 run-002](05_ui_accessibility/SF-UI-005_order-path/run-002_2026-12-21/result.md) |
| 2026-12-21 02:10 +07:00 | BUG-29 | Open → Open | QA (Quốc Anh) | Same overlap also seen on S35 | [SF-UI-005 run-002](05_ui_accessibility/SF-UI-005_order-path/run-002_2026-12-21/result.md) |
| 2026-12-21 04:20 +07:00 | BUG-39 | — → Open | QA (Quốc Anh) | Found by SF-REL-001 at `8e1c2d7` | [SF-REL-001 run-001](08_reliability/SF-REL-001_session-ends-during-a-form/run-001_2026-12-21/result.md) |
| 2026-12-21 06:05 +07:00 | BUG-41 to BUG-44 | — → Open | QA (Quốc Anh) | Found by SF-REL-002 and SF-REL-003 at `8e1c2d7` | [SF-REL-002 run-001](08_reliability/SF-REL-002_submit-failures-and-retries/run-001_2026-12-21/result.md), [SF-REL-003 run-001](08_reliability/SF-REL-003_failed-uploads/run-001_2026-12-21/result.md) |
| 2026-12-21 21:25 +07:00 | BUG-45 to BUG-47 | — → Open | QA (Quốc Anh) | Found by SF-AI-001 at `8e1c2d7` | [SF-AI-001 run-001](09_ai/SF-AI-001_copilot-p0-replay/run-001_2026-12-21/result.md) |
| 2026-12-21 22:20 +07:00 | BUG-48 | — → Open | QA (Quốc Anh) | Found by SF-AI-002 at `8e1c2d7` | [SF-AI-002 run-001](09_ai/SF-AI-002_compare-and-policy-in-browser/run-001_2026-12-21/result.md) |
| 2026-12-21 22:20 +07:00 | BUG-45, BUG-47 | Open → Open | QA (Quốc Anh) | Seen again in the browser | [SF-AI-002 run-001](09_ai/SF-AI-002_compare-and-policy-in-browser/run-001_2026-12-21/result.md) |
| 2026-12-22 12:54 +07:00 | BUG-49 | — → Open | Thanh / Codex | Observed one 503 outside the QA cycles. Cause under investigation | [SYS-MON-004 run-004](../staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-004_2026-12-22/result.md) |
| 2026-12-22 13:09 +07:00 | BUG-49 | Open → In Progress | Thanh / Codex | Reproduced missing configuration locally. Production settings and retest pending | [Production checklist](../../../../integrations/n8n/bug-49-segmentation.vi.md) |
| 2026-12-22 20:10 +07:00 | BUG-61 to BUG-63, BUG-67 to BUG-70 | — → Open | QA (Quốc Anh), AI agent | Found by SF-UAT-006 at `477efc14`; BUG-61 needs an owner decision | [SF-UAT-006 run-001](04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) |
| 2026-12-22 20:10 +07:00 | BUG-64 | — → Open | QA (Quốc Anh), AI agent | Found by an extra check in SF-UAT-004 at `477efc14` | [SF-UAT-004 run-001](04_uat/SF-UAT-004_design-with-logo/run-001_2026-12-22/result.md) |
| 2026-12-22 20:10 +07:00 | BUG-65, BUG-66 | — → Open | QA (Quốc Anh), AI agent | Found by SF-UAT-005 at `477efc14` | [SF-UAT-005 run-001](04_uat/SF-UAT-005_ask-dony-to-design/run-001_2026-12-22/result.md) |
| 2026-12-22 20:10 +07:00 | BUG-29 | Open → Open | QA (Quốc Anh), AI agent | Also at 1440 px: the buttons cover the right end of "Customize this product" and of the artwork actions in the design tool | [SF-UAT-003 run-001](04_uat/SF-UAT-003_find-product-and-price/run-001_2026-12-22/result.md) |
| 2026-12-22 20:38 +07:00 | BUG-61 | Open → Closed (not a defect) | QA (Quốc Anh) | The team had already settled that a Customer who is unhappy with the sample talks to Dony outside the website | [Decision](#bug-61) |
| 2026-12-22 20:38 +07:00 | BUG-62 to BUG-64, BUG-66 to BUG-70 | Open → Verified on the branch | QA (Quốc Anh), AI agent | Fixed and checked by the same agent; the PR reviewer should confirm | [Fix check](04_uat/UAT-fix-check_2026-12-22/result.md) |
| 2026-12-22 20:38 +07:00 | BUG-65 | Open → Verified on the branch | QA (Quốc Anh), AI agent | Fixed and checked by the same agent; the PR reviewer should confirm | [SF-UAT-005 run-002](04_uat/SF-UAT-005_ask-dony-to-design/run-002_2026-12-22/result.md) |
| 2026-12-22 21:45 +07:00 | BUG-49 | In Progress → Resolved | Thanh / Codex | An Khánh supplied the missing Storefront settings and redeployed. One signed-in AI preview passed. Formal review pending. | [Production settings](https://github.com/ankhanhwork/weavelink-project/commit/99390f27) · [Production retest](../staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-005_2026-12-22/result.md) |

For each new issue add a section with steps, expected and actual outcomes, affected role and build, reproducibility, scope, root cause, fix, subsequent attempts and closure decision. Keep all failed retests visible.

### BUG-61

**The Customer cannot ask for a changed sample.** High when reported · P1 · **Closed, not a defect** · [SF-UAT-006 run-001](04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) step 7.

- Steps: place an order with a sample, let Sales Admin dispatch the sample, open the order as the Customer.
- Expected: approve the sample, or request a revision with a reason (PRD M-7 and §6 criterion 2; MFG-06 BR-015, BR-020 and the state table; spec sync 2 of 2026-12-22 still keeps it).
- Actual: only "Approve received sample", with "If it does not, send a cancel request below." Seen once, on SO-2026-0132 at `477efc14`.
- Cause: commit `d531c01c` removed the form from `apps/storefront/src/app/orders/[id]/detail.tsx`. The server action is still in `apps/storefront/src/lib/orders.ts`.
- **Decision, 2026-12-22 (reported by Quốc Anh as already settled by the team):** a Customer who is unhappy with the sample discusses it with Dony outside the website. The form stays removed and the page is not changed.
- Still written the old way, not changed here: PRD M-7 and §6 criterion 2, MFG-06 BR-015 and BR-020, S35; the Staff sentence "approve or request a revision"; the stored sample-delivered notice; and the Customer sentence that offers only a cancel request. The owner may align them.
- SYS-INT-002 and SYS-INT-003 cover the revision through the API, so they do not notice a missing form.

### BUG-49

**Subject segmentation returned 503 on Production.** Medium · P2 · Resolved · [SYS-MON-004 run-004](../staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-004_2026-12-22/result.md) · outside Cycle 4.

- A Customer using the Storefront design editor should be able to preview a separated subject when the service is available. On 2026-12-22 at 12:41:53 +07:00, the only `POST /api/designs/segment` in the sample returned 503 in 822 ms. The export identifies `main`. The exact build, input and visible fallback are unknown.
- [Production retest](../staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-005_2026-12-22/result.md) on 2026-12-22 at 21:41 +07:00. One signed-in AI request returned 200 with a transparent PNG. The Customer cancelled the preview without saving. The unavailable-service fallback was not exercised.
- The 20 December handoff recorded no hosted segmentation URL or secret. The target workflow is published. Local checks of the [handler](../../../../apps/storefront/src/lib/design-segmentation.ts) reproduced a 503 before the provider call with either setting missing, a 429 with zero allowance and a different 503 message for an upstream error. A valid stub returned a PNG. The export did not include the response body.
- An Khánh confirmed that the Production settings were missing, supplied the URL, secret and allowance and redeployed `24f9fac3` ([Production settings](https://github.com/ankhanhwork/weavelink-project/commit/99390f27)). The failed request lacks a response body, so the precise 503 path cannot be proven retrospectively. The run-005 deployment IDs match `91f94c12`. The request export confirms one segmentation POST returning 200 in 16,554 ms. Independent review remains pending.

### BUG-17 · Medium · Storefront · price sorting in the catalog API

- Steps: `GET /api/catalog?page_size=100&sort=unit_price_vnd` (or `price_desc`), Guest.
- Expected: products ordered by the From price (MFG-04, S14 sort).
- Actual: ordered by creation date (equal prices by name). Observed ascending: 49000, 196000, 219000, 49000, …
- Affected: `dev` `4e90c08` (code unchanged since `6ee3c60`, 2026-11-23). Always reproducible when the products differ in price and creation time.
- Not affected: the catalog page (`view=styles` sorts again) and Finder (drops `sort`).
- Root cause: operator precedence in `apps/storefront/src/lib/catalog-query.ts:58` (`a ?? b ? x : y`). Likely fix: parenthesise, `byPrice(a,b) ?? (input.sort==="created_at" ? … : …)`.
- Fix (2026-12-18): parenthesised as above. A new unit test sorts three products by price both ways and fails without the fix.
- Why unit tests missed it: no case sorts by price without `view=styles`.

### BUG-18 · High · Storefront · a sample revision quote cannot be accepted

- Steps: an order in `SampleShipped`; request a sample revision with a reason; save a changed design; request the replacement quote (201); submit it with `POST /api/orders`.
- Expected: the same order continues with the new design version and quote (MFG-06 BR-015, [PRD §6](../../../prd.md)).
- Actual: 503 `ORDER_UNAVAILABLE`. The order keeps the rejected design, and the quote stays unused and blocks another one until it expires after 30 minutes. Reproduced 4 of 4 times, with and without a fee.
- Root cause: since `76821fc` the update in `createOrder` (`apps/storefront/src/lib/orders.ts`) also sets `orders.sample_fee_vnd`, but `20261216150000_buyer_declaration_sample_rules.sql` gives the order role `weavelink_orders` no UPDATE right on that column. The database log shows "permission denied for table orders" at each attempt. It worked before: three orders accepted a revision in November.
- Likely fix: a migration granting `update(sample_fee_vnd)` on `app_private.orders` to `weavelink_orders`. A second or later revision also needs the BUG-19 fix. Not applied here.
- Check after the fix: `orders/[id]/detail.tsx` treats any past revision request as still pending, so the approve button may stay hidden once the new quote is accepted. Read from code only; confirm in the browser.
- Fix (2026-12-18): migration `20261217191055_order_sample_fee_total.sql` grants the missing column right, and is applied to the shared database. The order page now follows the latest revision event, so the approve button returns once the quote is accepted. Confirmed in the browser by SYS-INT-003 step 2.

### BUG-19 · High · Storefront · an order with a paid sample cannot be placed

- Steps: quote 49 garments with `sample_requested: true` (201, fee 130,000 VND, total 6,530,000 VND); submit the quote.
- Expected: the order is created and its total includes the sample fee (MFG-06 owner decisions 2026-12-16).
- Actual: 503 `ORDER_UNAVAILABLE`, no order. No stored order has a sample fee above 0.
- Root cause: the check `orders_total_with_design_fee_check` still requires the total to equal merchandise − discount + shipping + tax + design fee, without `sample_fee_vnd`. The database log shows this constraint being violated.
- Likely fix: a migration that adds `sample_fee_vnd` to that check. Not applied here.
- Fix (2026-12-18): the same migration adds the sample fee to the total check, and to `allocate_design_fee`, which recomputes the total of an order with a design fee and would have dropped it. The order, payment, production choice, Staff order and Staff contract pages now show a "Sample fee" line, so the lines add up to the total. A design fee together with a sample fee was checked only in a rolled-back database transaction.
- Why unit tests missed BUG-18 and BUG-19: `sample-terms` tests only the fee calculation, not the database.

### BUG-20 · Medium · Storefront · the rejected design can be approved again

- Steps: in `SampleShipped`, request a sample revision; without a new design or quote, send `approve-digital`.
- Expected: refused until a new design and quote are accepted (MFG-06 BR-015).
- Actual: 200. The order moves to `DigitalDesignApproved` on the rejected design and went on to a signed contract in the test. This also avoids the fee for a later revision.
- Root cause: `approve-digital` in `actOnOrder` checks only the status `AwaitingDigitalApproval`, not whether the latest sample is `RevisionRequested` for the previous cycle. Older than the December changes.
- Likely fix: refuse approval in that situation. Fix BUG-18 first or together: while it is open, this path is the only way such an order can continue.
- Fix (2026-12-18): approval answers 409 `REVISED_DESIGN_REQUIRED` while the order still uses the design whose sample was sent back. No stored order had moved on that way, apart from Cancelled test orders.

### BUG-21 · Medium · Storefront · a superseded quote still creates an order

- Steps: request a quote; choose standard production, which issues a replacement quote; submit the first quote, then the second.
- Expected: the superseded quote returns to requote and review ([S33](../../../spec/screens/S33-order-summary.md) #7).
- Actual: both create an order (`SO-2026-0069` and `SO-2026-0070`, then `SO-2026-0072` and `SO-2026-0073`).
- Root cause: `createOrder` checks that the quote is unused and unexpired, but not whether another quote has `replaces_quote_id` pointing to it.
- Likely fix: refuse with 409 `QUOTE_UNAVAILABLE` when a replacement exists.
- Fix (2026-12-18): `createOrder` refuses it, after locking the quote, with a message that points to the latest quote.

### BUG-23 · Low · Storefront · outdated customer types on the design request form

- Steps: open Request design service on any product and read "Important notes".
- Expected: text that matches the current customer types, Business Buyer and Individual (owner decision 2026-12-17). Individual customers may ask for Dony design support.
- Actual: "Creative design from scratch is for Business Buyers. Reseller Shops provide their own artwork for validation or rework."
- Where: `apps/storefront/src/app/design-requests/new/request-form.tsx:51`.
- Fix (2026-12-18): "Dony can design from scratch for companies and for individual buyers, or rework artwork you already have.", with Vietnamese text. The other two notes on that card still have no Vietnamese text; that was so before. Note: S24 §5 still describes Reseller Shops; the owner's decision of 2026-12-17 takes precedence, and the spec is not edited here.

## Tester 1 history

2026-11-10 · NA · dev-na-tester1-uat · base 0298cd5 · localhost with synthetic data. Initial observations, developer updates and branch acceptance are distinct. The pre-PR check still required independent confirmation. Mixed results remain mixed.

[Other app and shared issues](../staff/bug_report.md#tester-1-history) · [System history](../../test_report.md#tester-1-baseline) · [Integration matrix](../../test_report.md#integration-review)

### BUG-01 · Cao · Cần quyết định — Storefront chỉ hiện 20/50 sản phẩm Published; sản phẩm mới tạo ở Staff không bao giờ lên Storefront
- **Trang/Spec:** Storefront S14 `/catalog`, S01; Staff S16/S17. Spec: MFG-04 FR-001, SC-001 ("Published products"), S14 acceptance #1; test X1/X3.
- **Tái hiện:** Đăng nhập Staff (Sales Admin) → `/admin/products` thấy 54 sản phẩm (50 Published: Bảo hộ 17, Thun 10, Khoác 9, Polo 9, Sơ mi 9). Mở Storefront `/catalog` → "Showing 20 of 20" (Bảo hộ 8, Khoác 8, Polo 4). `GET /api/catalog?category=Thun` → 0.
- **Thực tế:** `apps/storefront/src/lib/catalog-query.ts:29` chỉ cho qua SKU nằm trong danh sách cố định (`hasCatalogPresentation`), dòng 32 cắt cứng 20. Sản phẩm mới Publish ở Staff (kể cả đủ ảnh) không có trong danh sách này nên không hiện ở Home/Catalog/tìm kiếm.
- **Mong đợi:** Mọi sản phẩm Published hợp lệ hiện ở Catalog, phân trang theo `page_size` (≤100).
- **Ghi chú:** Build log 08/11 ghi giới hạn 20 sản phẩm do chủ dự án yêu cầu để demo. Cần chủ dự án xác nhận giữ hay bỏ trước R10.

| Issue | Developer update | Details |
|---|---|---|
| BUG-01, BUG-02 | Đã sửa trong code, chưa tái kiểm độc lập | Catalog hiện 50/50 sản phẩm Published, phân trang 20/20/10, sản phẩm Thun tìm được bằng SKU |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-01 | PASS | `/api/catalog` trả 50 (khớp 50 Published bên Staff), 3 trang 20/20/10 | `catalog-query.ts`, `catalog-presentation.ts` |

### BUG-02 · TB — Sản phẩm Published ngoài danh sách vẫn mở được bằng URL nhưng không tìm/liệt kê được
- **Spec:** S15 acceptance #1, S14 acceptance #1/#2 (cùng quy tắc hiển thị).
- **Tái hiện:** Trên Storefront mở `/products/bf86a373-470c-4ed3-9c91-22850cf71746` (SKU `DEMO-MFG04-TEE-08`, Published).
- **Thực tế:** Trang chi tiết trả 200; nhưng `GET /api/catalog?q=DEMO-MFG04-TEE-08` → 0 kết quả, không có trong Catalog.
- **Mong đợi:** Cùng một quy tắc hiển thị cho danh sách, tìm kiếm và chi tiết.
- **Đã đạt:** Draft/Hidden/Archived đều trả 404 ở cả API lẫn trang (S15-3 ✓).

| Issue | Developer update | Details |
|---|---|---|
| BUG-01, BUG-02 | Đã sửa trong code, chưa tái kiểm độc lập | Catalog hiện 50/50 sản phẩm Published, phân trang 20/20/10, sản phẩm Thun tìm được bằng SKU |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-02 | PASS | SKU `DEMO-MFG04-TEE-08` tìm được và mở được; Draft/Hidden/Archived → 404 ở API và trang | `catalog-query.ts` |

### BUG-04 · TB — Bộ lọc/từ khóa gợi ý trỏ tới danh mục không có sản phẩm
- **Spec:** S14 (bộ lọc allowlist theo dữ liệu hiện có), MFG-04 §5.4.
- **Tái hiện:** `/catalog` → ô Category có "Thun", "Sơ mi"; từ khóa phổ biến "thun". Chọn Category = Thun.
- **Thực tế:** 0 sản phẩm ("Thun" và "Sơ mi" không có sản phẩm nào trong danh sách hiển thị — hệ quả BUG-01). Cũng không kiểm chứng được ca `aothun` (SC-004) vì không có sản phẩm thun hiển thị.
- **Mong đợi:** Chỉ liệt kê danh mục/từ khóa có kết quả, hoặc catalog có sản phẩm tương ứng.

| Issue | Developer update | Details |
|---|---|---|
| BUG-04 | Đã sửa trong code, chưa tái kiểm độc lập | Danh mục và từ khóa phổ biến chỉ hiện khi có sản phẩm Published tương ứng; `aothun` trả 9 kết quả |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-04 | PASS | Cả 5 danh mục đều có sản phẩm; `aothun` 9 kết quả, Thun 9, Sơ mi 9; danh mục/từ khóa chỉ hiện khi có sản phẩm | `catalog-query.ts`, `tests/catalog-query.test.mjs` |

### BUG-06 · Thấp · Cần quyết định — Trang Contact lệch spec S03
- **Tái hiện:** `/contact`.
- **Thực tế:** (a) không có link website `dongphuc.dony.vn` (S03 mục 3 #5); (b) nút "Request Design Service" dẫn tới `/catalog` (nhãn không khớp đích; S03 không có CTA này, S24 hoãn trong MVP); (c) có thêm khối "Prepare your inquiry" (3 bước) không có trong spec.
- **Mong đợi:** Khớp S03 hoặc có quyết định đổi spec. Log 08/11 cho thấy (a)(b) là yêu cầu của chủ dự án.

No separate fix entry in this source.

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-06 | BLOCKED | Chờ quyết định theo spec S03 hay theo thay đổi đã yêu cầu | `contact/page.tsx` |

### BUG-07 · Thấp — About: ba thẻ "Business areas" là link tới /catalog
- **Tái hiện:** `/about`, thẻ "Fashion manufacturing →", "Export garment production →", "Uniforms and workwear →".
- **Thực tế:** cả ba đều dẫn `/catalog`, trong khi catalog chỉ có đồng phục/bảo hộ; spec S02 mục 3 #4 coi đây là nội dung thông tin tĩnh.
- **Mong đợi:** Không là link, hoặc dẫn đúng đích.

| Issue | Developer update | Details |
|---|---|---|
| BUG-07 | Đã sửa | Thẻ lĩnh vực ở About không còn là link |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-07 | PASS | 3 thẻ lĩnh vực là `<article>`, không phải link | `about/page.tsx` |

### BUG-08 · Thấp · Cần quyết định — "Request design service" đang hiển thị
- **Spec:** S01/S14/S15 "Mockup deviations": ẩn trong MVP vì S24 hoãn.
- **Thực tế:** Nút hiện ở S15 (`/design-requests/new?product_id=…`) và Contact. Kế hoạch dự án xây toàn bộ hệ thống nên có thể là chủ ý (R5 đã làm luồng này) — cần xác nhận quy tắc hiển thị cho bản hiện tại.

No separate fix entry in this source.

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-08 | BLOCKED | Chờ quyết định bản MVP hay bản đầy đủ | `products/[id]/page.tsx` |

### BUG-09 · Thấp — Tên sản phẩm khác nhau giữa các màn hình
- **Tái hiện:** Catalog hiện "Áo Gile Bảo Hộ Màu Hồng Phối Trắng Nổi Bật"; bấm "Customize this product" → công cụ thiết kế (S20) hiển thị "Áo bảo hộ lao động · Demo 4"; Staff S16 cũng dùng tên DB.
- **Nguyên nhân:** `catalog-presentation.ts` đổi tên/ảnh chỉ ở lớp hiển thị Storefront công khai.
- **Mong đợi:** Một tên nhất quán qua Catalog → thiết kế → đơn → Staff (spec SR-003/BR-006: snapshot đơn hàng giữ tên).

| Issue | Developer update | Details |
|---|---|---|
| BUG-09 | Đã sửa | Tên lấy từ DB cho mọi màn hình; giữ ảnh studio của 20 SKU cũ |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-09 | PASS | Cùng tên "Áo bảo hộ lao động · Demo 4" ở Catalog, chi tiết và công cụ thiết kế (Customer đăng nhập); ảnh studio của 20 SKU cũ được giữ | `catalog-presentation.ts` |

### BUG-11 · Thấp — Vùng bấm nhỏ hơn 24px (spec §8)
- Storefront 360px: link footer (17px cao), breadcrumb (18px), "← Back to results" (18px), "Clear all" (16px), "Request design service" (22px).
- Staff 360px: "Next" (19px), "Create product" (19px), "Back to products"/"Cancel"/"Edit design rules" (22px).

| Issue | Developer update | Details |
|---|---|---|
| BUG-11 | Đã sửa trừ footer | Footer là phần dùng chung, chờ xác nhận phạm vi |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-11 | PASS | 360px: không còn link dưới 24px ở Home, About, Contact, Catalog, chi tiết, footer; Staff các trang sản phẩm đạt | hai `globals.css` |
