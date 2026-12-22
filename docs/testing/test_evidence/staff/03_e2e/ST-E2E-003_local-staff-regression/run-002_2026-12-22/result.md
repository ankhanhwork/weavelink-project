# ST-E2E-003 · Staff localhost regression · PASS

22 December 2026, 17:07–17:12 ICT · Thanh / Codex · Windows, Edge, English · Staff production build on localhost:3001 · `dev-thanh-staff-regression` at `493814dc` based on `e325b44d`.

[Initial failure](../run-001_2026-12-22/result.md) · [Case](../../../test_cases.md) · [Defects](../../../bug_report.md) · [Staff report](../../../test_report.md)

All seven earlier fixes and five additional fixes passed the developer checks below. **Resolved** records a fix. Independent verification, release acceptance and screenshots remain pending.

## Earlier fixes and screenshot checklist

Save reviewed screenshots next to this file using the proposed names. Each image is pending. Record its actual date, role, environment and build when added. Mask identifying data. A screenshot from a later deployment belongs to that run. Keep these test results alongside the images for checks that involve movement or timing.

| ID | Fix | Expected and observed on localhost | Proposed image |
|---|---|---|---|
| BUG-34 | `a61d533c` | Inactive controls and Pipeline text are legible. No axe color-contrast violations on the sampled board, list, contracts, products or analytics screens. | `34_pipeline_contrast.png` |
| BUG-35 | `a61d533c` | Wide tables stay inside their regions. The page fits at 360 and 1440 px on Pipeline, Products, Categories and both contract version screens. | `35_categories_360.png` |
| BUG-36 | `a61d533c` | Sales and Sales Admin can focus the board and list. ArrowRight moves the overflowing region. | `36_pipeline_keyboard.png` |
| BUG-37 | `a61d533c` | Payments, Analytics and product sort show solid outlines. Tab into the PDF shows the outline and moving away clears it. | `37_pdf_focus.png` |
| BUG-38 | `a61d533c` | The product preview accepts focus and ArrowDown when scrollable. Repeated on create. Edit and design rules were checked in the [previous local run](../../../bug_report.md#staff-fixes-on-2026-12-22). | `38_product_preview.png` |
| BUG-40 | `a61d533c` | A simulated rejected edit (401) shows the expired-session and unsaved-change warning for both roles. The return path is preserved. A normal sign-in shows no warning. | `40_session_expired.png` |
| BUG-50 | `23781c89` and DB `20261222090315` | Real history reads returned HTTP 200. Sales had 0 versions and the empty message. Sales Admin had 210 versions and 210 panels. A simulated 503 showed an alert and Retry. Empty and populated responses rendered correctly after recovery. | `50_history_error.png`, `50_history_recovered.png` |

## Additional fixes in 493814dc

| ID | Initial symptom and cause | Retest | Proposed image |
|---|---|---|---|
| BUG-51 | A contract read failure used the product error handler and offered no retry. | A simulated database outage returns a contract-specific 503. Retry after an intercepted failed read restored the list and cleared the alert. | `51_contract_retry.png` |
| BUG-52 | Replacing the URL erased router state. Browser Back changed the URL while leaving case detail visible. | Both roles returned to the same list URL and row count after opening a case. | `52_back_to_list.png` |
| BUG-53 | Sales Admin fetched full details for every product to resolve thumbnails. Search sometimes returned 503 under that load. | The list now reads covers in a batch. No per-row detail requests in the Admin test. Both roles found one matching SKU and the image loaded. | `53_sku_result.png` |
| BUG-54 | A long email link expanded the Sales customer profile by 64 px at 360 px. | The link wraps. Both customer detail pages had zero document overflow. | `54_customer_360.png` |
| BUG-55 | Notification timestamps and the Buyer org ID label had low contrast. | No axe color-contrast finding on Notifications or System logs at either width. | `55_notifications.png`, `55_logs.png` |

## Procedure and results

1. Run workspace typecheck, both builds and the automated suite. All passed, 532/532 tests including 11 targeted catalog and order tests. The Staff product image tracing warning remains.
2. Start the built Staff app on localhost:3001. Enable `RUN_STAFF_UI=1`, `RUN_QUOTE_HISTORY=1` and `PLAYWRIGHT_CHANNEL=msedge`. Run `npm run test:e2e -- smoke staff-accessibility quote-history --grep-invert "Storefront home" --reporter=list`. All 6 cases passed. [Smoke](../../../../../../../tests/e2e/smoke.e2e.mjs) · [Staff UI](../../../../../../../tests/e2e/staff-accessibility.e2e.mjs) · [History](../../../../../../../tests/e2e/quote-history.e2e.mjs).
3. Separately open Orders while signed out. Staff sign-in appeared. Sign in with each demo role and walk the screens below. Check 1440 × 900 and 360 × 800 with axe 4.14.1 for contrast and scrollable-region focus, and compare document width to viewport width. All 26 role/screen combinations passed at both widths. These are targeted checks, not full accessibility certification.
4. Log out after each walkthrough. All three final logout requests returned HTTP 200. No business submissions, invitation sends, hosted deployment, external AI or workflow calls. The production-mode localhost server lacks the Vercel telemetry endpoints. Their script requests returned 404 and were excluded from application API results.

| Role | Checked screens | Additional observation |
|---|---|---|
| Sales Admin (14) | Pipeline board, Orders list, Customers, customer detail, Contracts, Payments, payment detail, Planning, Analytics, Categories, new product, Profile, Notifications, Products | 20 list rows. Contract edit links available. |
| Sales (8) | Pipeline board, Orders list, Customers, customer detail, Contracts, Profile, Notifications, Products | 3 assigned list rows. No contract or product edit links. |
| System Admin (4) | Staff accounts, invitation form, customer accounts, logs | Role filter reduced 9 rows to 4. Customer accounts showed 20 rows and logs showed 5. Invitation left unsent. |

Hosted ST-E2E-001/002, independent ST-UI and ST-REL retests, real session revocation, and write-heavy cross-portal journeys remain separate.
