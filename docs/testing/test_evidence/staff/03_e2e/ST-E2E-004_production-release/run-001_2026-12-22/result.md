# ST-E2E-004 · Production release regression · run-001

**PASS for the checks below.** The 12 issues remain **Resolved**. The developer repeated the checks. No independent tester has submitted results.

[Staff Production](https://weavelink-staff.vercel.app/) · [PR #205](https://github.com/ankhanhwork/weavelink-project/pull/205) · [Release commit](https://github.com/ankhanhwork/weavelink-project/commit/91f94c12f811a5deaf1971fca77e2f5f9725e217) · [Defects and original failures](../../../bug_report.md) · [Local candidate run](../../ST-E2E-003_local-staff-regression/run-003_2026-12-22/result.md) · [Quote history retest](../../../04_uat/ST-UAT-005_quote-history/run-003_2026-12-22/result.md)

## Release and method

- Thanh / Codex, 22 December 2026, 17:55–18:00 ICT. Windows, Edge 159.0.4402.72, English. Single browser session at a time, separate demo logins for Sales, Sales Admin and System Admin. Viewports 1440 × 900, 360 × 800 and 1760 × 1000 for the wide product table.
- GitHub recorded the merge by `ankhanhwork` at 17:52:31. The main commit `91f94c12` and tested dev head `1ae5be3d` have the same Git tree. Vercel reported successful deployments on this main commit for Storefront at 17:53:41 and Staff at 17:55:23. The hosted Staff browser run began at 17:55:35. The application does not report a commit SHA directly. Storefront deployment status only was checked.
- The walkthrough used the same key assertions as [Staff keyboard and recovery](../../../../../../../tests/e2e/staff-accessibility.e2e.mjs) and [quotation history](../../../../../../../tests/e2e/quote-history.e2e.mjs) with Playwright against Production. The repository test runner remains restricted to localhost. Allowed authentication, reads and a fixed sample PDF preview. No business form was submitted. Three controlled errors below were browser interceptions. No actual outage, order update or staff invitation.
- Signed-out Orders redirected to sign-in. All six demo session logouts returned 200 and subsequent session reads returned 401. Gray masks conceal identifying data. Images show observed states. The movement, response counts and request checks are recorded separately below.

## Findings and repeat steps

| Bug · fix | Role and action | Expected and observed | Evidence |
|---|---|---|---|
| BUG-34 · `a61d533c` | Sales opens Pipeline. Sales Admin opens Payments and Analytics. | Empty column text visible. No axe contrast finding on these sampled pages. | [Board](34_pipeline_contrast.png) |
| BUG-35 · `a61d533c` | Open Pipeline List in both roles and Categories as Sales Admin at 360 px. Use ArrowRight on the table. | Document overflow was zero. Categories scrolled 40 px within the region. The first column is deliberately offset in the image. | [Categories](35_categories_360.png) |
| BUG-36 · `a61d533c` | Sales focuses the board and presses ArrowRight. | Solid focus outline and horizontal movement of 40 px. | [Keyboard focus](36_pipeline_keyboard.png) |
| BUG-37 · `a61d533c` | Sales Admin tabs from the fixed sample selector into the PDF and focuses the active Payments and Analytics selectors. | Solid outline on the focused frame and selectors. | [Sample PDF](37_pdf_focus.png) |
| BUG-38 · `a61d533c` | Sales Admin focuses the new-product preview and presses ArrowDown. | Solid outline and 40 px vertical movement. This run sampled create only. | [Preview](38_product_preview.png) |
| BUG-40 · `a61d533c` | Sales attempts a demo phone edit with the request blocked in the browser and replaced by 401. | Login says the session ended and the change was not saved. No edit reached the service. | [Sign-in](40_session_expired.png) |
| BUG-50 · `23781c89` | Sales opens an empty history. Sales Admin receives a simulated 503 and selects Retry. | Sales received a real 200 with no versions. Retry fetched a real 200 and all 210 versions appeared. | [Empty](50_empty.png) · [Error](50_history_error.png) · [Recovery](50_history_recovered.png) |
| BUG-51 · `493814dc` | Sales Admin opens Contracts with the first list read replaced by 503 and selects Retry. | The message named Contracts and the actual retry restored templates. | [Alert](51_contract_retry.png) |
| BUG-52 · `493814dc` | Sales opens a case and uses browser Back. Also return using the breadcrumb in both roles. | Sales returned to the same URL and 3 rows. Breadcrumb returned to 3 and 20 rows respectively. | [Restored list](52_back_to_list.png) |
| BUG-53 · `493814dc` | Search for a nonexistent SKU, then an existing SKU in both roles. | Zero matches with an empty state, then one match. The Admin image loaded without per-row editor requests. | [Product](53_sku_result.png) |
| BUG-54 · `493814dc` | Sales opens the customer profile with a long email on a 360 px viewport. | Link and parent were each 196 px wide. No page overflow. | [Masked profile](54_customer_360.png) |
| BUG-55 · `493814dc` | Sales Admin opens Notifications. System Admin opens System logs. | No axe text contrast finding on either page. | [Timestamps](55_notifications.png) · [Log filter](55_logs.png) |

## Adjacent checks and limits

Sales had 12 product rows and no template edit links. The matching product opened without editing actions. Sales Admin had 20 initial products, the add-lead and create-product controls, 20 contract rows, 20 payment rows and a populated Analytics page. The System Admin role filter reduced 9 accounts to 4. The invitation form was opened and left unsent.

The first extra Admin walkthrough looked for “Add lead” without the plus prefix and an exact URL suffix that omitted the return parameter. Those selectors failed. The first Analytics focus check also failed before controls settled. Repeating with the visible add button, the create route with its query and a loaded enabled selector passed. No application code changed. The initial observations are retained here.

This is a targeted release retest. The older manually signed-in ST-E2E-001/002, all original accessibility steps, real second-tab revocation, write-heavy cancellation and batch workflows, and independent acceptance are outside this run. An independent tester must repeat the original failures, identify the build, role and time, and attach their own expected and observed results. Only a passing independent retest can advance a defect to Verified.
