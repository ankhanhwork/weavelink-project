# Staff regression · ST-E2E-003 · run-003

**Developer checks passed on localhost. Independent verification pending.**

[PR #205](https://github.com/ankhanhwork/weavelink-project/pull/205) · [Original findings](../run-001_2026-12-22/result.md) · [Earlier regression](../run-002_2026-12-22/result.md) · [Staff defect register](../../../bug_report.md) · [Test cases](../../../test_cases.md)

22 December 2026, 17:37–17:44 ICT · Thanh / Codex · Windows · Edge 159.0.4402.72 · English · http://localhost:3001 · Staff production build from dev `1ae5be3d939aa8c4b71495176733d59c9950aa9a`. The target main revision at PR creation was `24f9fac3`. The new head includes #204. This run is separate from the earlier local evidence at `493814dc`.

## Checks before deployment

- Both GitHub Actions verify jobs passed. Local typecheck and both builds passed. The Staff product image tracing warning remains. All **537 automated tests** passed, including the 11 catalog and Staff order checks.
- **6/6 browser cases** passed with `RUN_STAFF_UI=1`, `RUN_QUOTE_HISTORY=1` and `PLAYWRIGHT_CHANNEL=msedge`. Run `npm run test:e2e -- smoke staff-accessibility quote-history --grep-invert "Storefront home" --reporter=list` against the built local Staff app. [Sign-in](../../../../../../../tests/e2e/smoke.e2e.mjs) · [Pipeline and UI](../../../../../../../tests/e2e/staff-accessibility.e2e.mjs) · [Quotation recovery](../../../../../../../tests/e2e/quote-history.e2e.mjs).
- Signed-out access led to Staff login. Sales, Sales Admin and System Admin demo sessions were used for the additional checks. All three walkthrough logouts returned 200. The rejected save and initial 503 responses were simulated. Read retries used the app API. No business submission or schema change.
- Read-only inspection of the shared migration history found all seven PR migration names. Five version numbers differ between the repository and the recorded history. Matching names alone do not prove identical SQL. The earlier quote history migration is also recorded. No migrations were replayed.
- At the last GitHub check the PR was open, with no review recorded. Vercel reported missing project access for the commit author on both projects. No deployment for this head was available for retesting.

## Observations and independent retest checklist

The 14 reviewed captures are stored beside this report. Gray masks cover identifying fields. Images show the application during the developer run only. The keyboard movement and network checks are recorded in the observations below.

| Defect and fix | Repeat with demo data | Developer result and capture |
|---|---|---|
| BUG-34 · `a61d533c` | Inspect inactive controls and empty columns on Pipeline. | Sales board showed no axe contrast finding. [Board](34_pipeline_contrast.png) |
| BUG-35 · `a61d533c` | At 360 and 1440 px check wide tables and scroll inside the table. | The category region moved 40 px and the mobile document had zero horizontal overflow. [Categories after ArrowRight](35_categories_360.png) |
| BUG-36 · `a61d533c` | Focus the board and use ArrowRight. | The outline was solid and the board moved 40 px. [Focus](36_pipeline_keyboard.png) |
| BUG-37 · `a61d533c` | Tab from the sample selector into the PDF, then leave. Check Payments, Analytics and Products selects. | The outline appeared and cleared. The crop shows only the viewer border. [PDF focus](37_pdf_focus.png) |
| BUG-38 · `a61d533c` | Focus the product preview and use ArrowDown. | The new-product panel scrolled 40 px. [Preview](38_product_preview.png) |
| BUG-40 · `a61d533c` | Check both sales roles on a refused edit. Confirm no change and return path. | Mocked 401. Sign-in warned of unsaved changes. The ordinary login route had no warning. [Warning](40_session_expired.png) |
| BUG-50 · `23781c89` | Distinguish an unavailable history from zero versions, then retry. | Mocked 503 showed Retry. The live demo read returned HTTP 200 and 210 of 210 entries were displayed. [Failure](50_history_error.png) · [Recovered](50_history_recovered.png) |
| BUG-51 · `493814dc` | Fail the initial contract list read in a test session and retry. | A contract-specific alert appeared and the live retry restored templates. [Retry](51_contract_retry.png) |
| BUG-52 · `493814dc` | Open a case and use browser Back in each role. | List URL and row count restored. Sales returned to three rows. [Restored list](52_back_to_list.png) |
| BUG-53 · `493814dc` | Search for an existing SKU and observe requests. | One matching row and zero per-product editor requests. [Result](53_sku_result.png) |
| BUG-54 · `493814dc` | Open the Sales customer with a long email at 360 px. | Link and parent widths were both 196 px. The document fit the viewport. [Masked customer](54_customer_360.png) |
| BUG-55 · `493814dc` | Check notification timestamps and the Buyer org ID label. | No axe contrast finding on the sampled pages. [Notifications](55_notifications.png) · [System logs](55_logs.png) |

## Release gate

An independent tester should repeat each original failure on the deployed build and record the tester, time, role, deployment SHA, expected and actual result and evidence per issue. Link the failed run and fix in the register. Keep blocked issues Resolved. Mark only independently passing issues Verified and reopen any repeat failure. A PR approval alone cannot serve as the retest.

The two Production deployments, the deployed Staff retest, an independent user's evaluation and final release sign-off remain outstanding. No release claim is made for batch cancellation or real payment actions.
