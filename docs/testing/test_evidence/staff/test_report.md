# Staff test report

[Plan](../../test_plan.md) · [System report](../../test_report.md) · [Cases](test_cases.md) · [Defects](bug_report.md)

**Plan revision 2, 2026-12-22.** The [case register](test_cases.md) now describes `dev` `4a17a2ec`: five new Staff cases and nine new shared cases at planning time; SYS-INT-002, SYS-INT-003, SYS-E2E-001, SYS-E2E-002 and ST-UI-005 are rewritten and NOT RUN. Results below keep the build they ran on. See [Cycle 5](../../test_plan.md#21-cycle-5-the-next-run).

**[Independent retest](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md) · 91f94c12.** N.A. used Claude Code and reported 12 passes with no blocked items. The [supplement](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md) passed 5/5 remaining checks for BUG-35–38 and BUG-40. **All 12 original issues are Verified.** Lead closure remains open. [Additional observations](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#additional-observations) concern the loss of unsaved input during session expiry before a save and weaker focus feedback inside the Analytics date picker. The extra low-contrast contact is tracked under BUG-57. The independent check covered selected defects only. Full acceptance remains open.

**Local follow-up · 22 December.** [Staff regression](03_e2e/ST-E2E-003_local-staff-regression/run-004_2026-12-22/result.md) on `65f1fe0e` passed seven browser tests. The final scan covered 29 page and role combinations at two widths, including three exploratory System Admin screens. BUG-56–60 merged into dev through [PR #214](https://github.com/ankhanhwork/weavelink-project/pull/214) and passed the [independent localhost retest](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md) at `4a17a2ec`. N.A. used Claude Code and Playwright. **7/7 passed** including the two BUG-37 and BUG-40 follow-ups. BUG-56–60 are Verified. Sales desktop Activity fit without scrolling. The order 401 was simulated. See the [calendar focus and transient Sales 503 observations](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md#separate-observations). Lead closure and release regression remain open.

**Production · 91f94c12.** [Production release findings and 15 screenshots](03_e2e/ST-E2E-004_production-release/run-001_2026-12-22/result.md) · [PR #205](https://github.com/ankhanhwork/weavelink-project/pull/205) merged into main at `91f94c12`. Both Vercel deployments succeeded. [Self-verification](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) passed for all 12 fixes across the two Production runs. Codex performed the checks for Thanh. The formal decisions above supersede the developer-only status.

## Local regression on 2026-12-22

**Release candidate** · [ST-E2E-003 run-003 and local captures](03_e2e/ST-E2E-003_local-staff-regression/run-003_2026-12-22/result.md) at `1ae5be3d` passed 537 automated checks and six Edge cases. The 14 local screenshots cover the twelve fixes and are stored beside the report. The deployed main commit has the same Git tree.

[Initial run](03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) · [Retest and screenshot checklist](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md) · [Defects](bug_report.md)

The seven earlier fixes (BUG-34–38, BUG-40, BUG-50) and five new fixes (BUG-51–55) were **Resolved** on the local build at `493814dc`. All 532 automated tests, 6 browser cases and 26 role/screen checks passed. Each screen was checked at two widths. Historical failures and hosted results below retain their original outcomes.

## Staff UAT on 2026-12-22

**Staff update · 22 December 2026.** [BUG-72](05_ui_accessibility/ST-UI-007_staff-new-screens/run-004_2026-12-22/result.md) Verified on 9bbd7c8c by N.A. using Claude Code, two widths and seven masked images. [BUG-75](09_ai/ST-AI-001_analytics-grounding/run-002_2026-12-22/result.md) Resolved at cafebb4d, pending independent retest. [Chat ownership](09_ai/ST-AI-002_analytics-chat/run-002_2026-12-22/result.md) and [role decisions](06_security/ST-SEC-003_staff-role-matrix/run-003_2026-12-22/result.md) passed with isolated fixtures supplementing the live checks. [Staff build](01_automated/ST-AUT-001_staff-typecheck-build/run-008_2026-12-22/result.md) and [582 tests](01_automated/SYS-AUT-001_repository-test-suite/run-009_2026-12-22/result.md) passed. ST-UI-005 still awaits lead confirmation. Original run snapshots below retain their recorded outcomes.

### Staff follow-up on 9bbd7c8c

**9bbd7c8c · 22 December 2026 · 23:15–23:35 UTC+7.** Developer regression on localhost. 30 selected IDs, 27 PASS, 1 FAIL, 2 BLOCKED. Pass rate 27/28 (96.4%). Execution coverage 28/30 (93.3%). The 20 automated IDs include both builds, the repository suite and its 17 mapped groups. These are overlapping gates, not extra tests. 581/581 tests passed once counted by test. No release decision.

- All five developer UAT journeys passed. [ST-UAT-001](04_uat/ST-UAT-001_staff-orders-login/run-003_2026-12-22/result.md) · [ST-UAT-002](04_uat/ST-UAT-002_sales/run-003_2026-12-22/result.md) · [ST-UAT-003](04_uat/ST-UAT-003_sales-admin/run-003_2026-12-22/result.md) · [ST-UAT-004](04_uat/ST-UAT-004_system-admin/run-003_2026-12-22/result.md) · [ST-UAT-005](04_uat/ST-UAT-005_quote-history/run-005_2026-12-22/result.md). Independent member acceptance and BUG-72 review remain separate.
- [ST-UI-007](05_ui_accessibility/ST-UI-007_staff-new-screens/run-003_2026-12-22/result.md) passed 24/24 sampled checks at two widths including both S57 redirect destinations. [ST-INT-005](02_integration/ST-INT-005_category-tree/run-001_2026-12-22/result.md) passed with isolated writes and rollback. [SYS-AUT-001](01_automated/SYS-AUT-001_repository-test-suite/run-008_2026-12-22/result.md) contains the mapped results.
- [ST-AI-001](09_ai/ST-AI-001_analytics-grounding/run-001_2026-12-22/result.md) failed once on stage counts. [BUG-75](bug_report.md#bug-75--analytics-stage-counts--resolved) remains open despite one successful repeat. [ST-AI-002](09_ai/ST-AI-002_analytics-chat/run-001_2026-12-22/result.md) needs a second live Sales Admin. [ST-SEC-003](06_security/ST-SEC-003_staff-role-matrix/run-002_2026-12-22/result.md) needs additional isolated fixtures. ST-UI-005 still awaits lead confirmation. Shared order, mailbox and release runs are outside this selection.

### Earlier Cycle 5 target

**Cycle 5 · 22:18–22:36 UTC+7** · **5/5 Staff UAT journeys passed in developer regression** at `c29e8ba1`. This is separate from independent member acceptance. ST-INT-006 matched all four reference balances. ST-UI-007 failed at both widths on the S54 design request button (BUG-72). ST-SEC-003 has partial read evidence only. The full matrix requires additional fixtures.

[ST-UAT-001](04_uat/ST-UAT-001_staff-orders-login/run-002_2026-12-22/result.md) · [ST-UAT-002](04_uat/ST-UAT-002_sales/run-002_2026-12-22/result.md) · [ST-UAT-003](04_uat/ST-UAT-003_sales-admin/run-002_2026-12-22/result.md) · [ST-UAT-004](04_uat/ST-UAT-004_system-admin/run-002_2026-12-22/result.md) · [ST-UAT-005](04_uat/ST-UAT-005_quote-history/run-004_2026-12-22/result.md) · [Cycle 5 summary](../../test_report.md#cycle-5-staff-local-checks)

### Earlier Production checks

The first [Production](https://weavelink-staff.vercel.app/) run passed 4/5 cases. After the database update, [ST-UAT-005 run-002](04_uat/ST-UAT-005_quote-history/run-002_2026-12-22/result.md) confirmed successful reads for both roles. Local 503 recovery also passed. The latest results cover 5/5 selected cases across these environments. [Production run-003](04_uat/ST-UAT-005_quote-history/run-003_2026-12-22/result.md) passed with a simulated failure followed by a successful real retry. Independent acceptance remains open.

| Case and evidence | Outcome | Business observation |
|---|---|---|
| [ST-UAT-001](04_uat/ST-UAT-001_staff-orders-login/run-001_2026-12-22/result.md) | PASS | Signed-out users opening Orders reach Staff sign-in before any records. |
| [ST-UAT-002](04_uat/ST-UAT-002_sales/run-001_2026-12-22/result.md) | PASS | Sales can return to three assigned list rows, find a product by SKU and view contracts without edit controls. |
| [ST-UAT-003](04_uat/ST-UAT-003_sales-admin/run-001_2026-12-22/result.md) | PASS | Sales Admin sees Lead In, product and contract controls, payment transactions and Analytics. |
| [ST-UAT-004](04_uat/ST-UAT-004_system-admin/run-001_2026-12-22/result.md) | PASS | System Admin filtered nine employees to four matching Sales rows and opened the invitation form without sending it. |
| [ST-UAT-005](04_uat/ST-UAT-005_quote-history/run-003_2026-12-22/result.md) | PASS | [Initial 503](04_uat/ST-UAT-005_quote-history/run-001_2026-12-22/result.md) resolved. Production read and recovery retested on `91f94c12`. |

Codex ran the browser tasks on Windows Edge 159 at 1440 × 900 in English, outside a release cycle. The deployed SHA was unavailable. Demo accounts, one guest case, no business submissions. Each role returned to login with a 401 session check. One extra Sales diagnostic browser stalled and was closed without confirmed server logout. Counts are by business case, including one exploratory check. Independent member acceptance, write paths, cross-account isolation, mobile and release regression remain open.

## Evidence index

[System history](../../test_report.md#tester-1-baseline) · [Integration matrix](../../test_report.md#integration-review) · [Historical cases](test_cases.md#tester-1-procedures) · [R6-1 results](test_cases.md#r6-1-history)

- [Historical UI images](05_ui_accessibility/legacy/) require classification by screen and role. Keep fixture images separate from actual UAT claims.
- [Storefront integration records](../storefront/02_integration/legacy/) include historical shared discovery and design data. Review role boundaries before assigning coverage.
- [Demo SQL](../../../../tools/fixtures/catalog-style-demo-products.sql) is an archived fixture. Its header describes old assumptions. Do not run it against shared data.

## Tester 1 results

2026-11-10 · localhost · [Shared baseline and limits](../../test_report.md#tester-1-baseline) · [Defect history](bug_report.md#tester-1-history)

| Screen | Status | Actual result | Reference |
|---|---|---|---|
| S16 Product List | PASS | Tab có số đếm, lọc Category, thumbnail, nút Create nổi bật, phân quyền đúng | `product-list.tsx`, `staff-catalog.ts` |
| S17 Create | PASS | Tên bắt buộc 1..120 ký tự; lỗi hiện dưới từng trường và tự xóa khi sửa; không lưu dở dang | `product-input.ts`, `product-editor.tsx` |
| S18 Edit | PASS | Mở bản nháp lịch sử đúng dữ liệu; xung đột phiên bản → 409; chuyển trạng thái sai bị chặn | `product-editor.tsx`, `product-admin.ts` (không đổi) |
| S19 Design rules | PASS (mở trang, lỗi theo trường) / BLOCKED (lưu quy tắc) | Trang mở và dùng chung form/lỗi; chưa kiểm tra lưu quy tắc hợp lệ/không hợp lệ, vùng in và phụ phí | `product-editor.tsx` (chế độ `rules`) |

## Other historical results

R6-1 · 10 Staff checks passed including the [ST-07 correction](bug_report.md#r6-1-shipping-date-correction). ST-10 was not run. Both shared cases passed. Count them once under SYS. See [27 November reconciliation](../../test_report.md#integration-review).

## Current method coverage

| Method | Applicable | Pass | Fail | Blocked | Not run | Evidence and open risks |
|---|---|---|---|---|---|---|
| Automated | 9 | 9 | 0 | 0 | 0 | [Workspace regression](01_automated/SYS-AUT-001_repository-test-suite/run-007_2026-12-22/result.md) · 562/562, 98 files in 17 groups. Typecheck and both builds passed. The image tracing warning remains. |
| Integration | 6 | 6 | 0 | 0 | 0 | ST-INT-001 to 004 PASS at `b68bc51` (C3-13). Shared SYS-INT-001 passed there; SYS-INT-002 and 003 are rewritten (not run). [ST-INT-005](02_integration/ST-INT-005_category-tree/run-001_2026-12-22/result.md) passed in isolation. [ST-INT-006](02_integration/ST-INT-006_customer-totals/run-001_2026-12-22/result.md) passed. Scripts in [tests/integration/](../../../../tests/integration/) |
| E2E | 4 | 4 | 0 | 0 | 0 | [Sales Admin](03_e2e/ST-E2E-001_sales-admin-screens-hosted/run-002_2026-12-22/result.md) 12/12 and [Sales](03_e2e/ST-E2E-002_sales-screens-hosted/run-001_2026-12-22/result.md) 6/6 in Production at 91f94c12 using automated demo login. [ST-E2E-003](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md) passed locally. ST-E2E-004 passed at release. Manual login variant pending. |
| UAT | 5 | 5 | 0 | 0 | 0 | [Staff, 2026-12-22](#staff-uat-on-2026-12-22). BUG-50 UI fix deployed and retested. Independent acceptance pending. |
| UI and accessibility | 7 | 6 | 0 | 0 | 1 | [Pipeline](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-004_2026-12-22/result.md), [orders](05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-003_2026-12-22/result.md) and [products](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-003_2026-12-22/result.md) passed the developer checks. ST-UI-001 and 006 previously passed. ST-UI-005 awaits lead scope confirmation; [ST-UI-007](05_ui_accessibility/ST-UI-007_staff-new-screens/run-001_2026-12-22/result.md) failed (BUG-72). [Retest](05_ui_accessibility/ST-UI-007_staff-new-screens/run-002_2026-12-22/result.md) passed on `4f210f54`. Full visual review remains open. |
| Authorization | 3 | 3 | 0 | 0 | 0 | ST-SEC-002 (signed out) PASS 21/21, hosted Production `main` `67656555`, read-only, 2026-12-21. ST-SEC-001 PASS 22/22 at `b68bc51`: two Sales users cannot see or change each other's customer, nor a lead without an owner. The role matrix of the new screens is [ST-SEC-003](06_security/ST-SEC-003_staff-role-matrix/run-003_2026-12-22/result.md), combined browser and isolated checks |
| Performance | 1 | 1 | 0 | 0 | 0 | ST-PERF-001 is a one-visitor observation of the hosted sign-in screens. No load test of Staff is recorded |
| Reliability | 3 | 3 | 0 | 0 | 0 | [ST-REL-001](08_reliability/ST-REL-001_staff-session-ends-during-an-action/run-003_2026-12-22/result.md) passed for intercepted writes after real session logout. ST-REL-002 and SYS-REL-001 retain their prior passes. |
| AI | 2 | 2 | 0 | 0 | 0 | [ST-AI-001](09_ai/ST-AI-001_analytics-grounding/run-002_2026-12-22/result.md) focused retest with local selector and [ST-AI-002](09_ai/ST-AI-002_analytics-chat/run-002_2026-12-22/result.md) isolated second account. Member review pending. |
| Monitoring | 2 | 2 | 0 | 0 | 0 | ST-MON-001 and ST-MON-002 PASS on 2026-12-21, local isolated target at merged `dev` `f74f522b`. Shared SYS-MON-001 (logs, request IDs, health) and SYS-MON-002 (stopped app, stored metrics) PASS. [SYS-MON-003 run-002](10_monitoring/SYS-MON-003_hosted-sites/run-002_2026-12-22/result.md) PASS on 2026-12-22. All 120 external checks passed and the rehearsal alert cleared. [SYS-MON-004 run-005](10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-005_2026-12-22/result.md) PASS on Production `91f94c12` (2026-12-22). All 20 product image requests returned 200. Neither pending asset from the previous five 404s was requested. Peak memory was 231 MB across 204 requests. No 5xx or runtime errors observed during the retest. Continuous monitoring, extended retention and an approved SLO remain open. |

## Cycle snapshots

| Cycle, date and SHA | Scope and environment | Attempts and unique outcomes | Changes after fixes | Outstanding defects and limitations | Reviewer and evidence |
|---|---|---|---|---|---|
| Cycle 4 · 2026-12-21 · `8e1c2d7` | Interface and accessibility (ST-UI-002 to 006), reliability (ST-REL-001, ST-REL-002, SYS-REL-001), AI (ST-AI-001); local Staff on the shared class database | 9 applicable: 3 pass (ST-UI-006, ST-REL-002, SYS-REL-001), 4 fail, 2 not run (ST-UI-005 waits for the lead; ST-AI-001 deferred to save AI credit) | None yet | BUG-34 to BUG-38 and BUG-40 open (1 Medium, 5 Low); pages with customer data scanned with `--private`, screenshots outside Git | QA (Quốc Anh); [system report](../../test_report.md#cycle-4-update-c4-18) |
| Cycle 5 · 2026-12-22 · `c29e8ba1` | Staff-only IDs on localhost | 9 runs, 7 pass, 1 fail, 1 blocked. Shared and Storefront gates counted separately. | No closures | BUG-72, role fixtures, member acceptance | [Thanh / Codex](../../test_report.md#cycle-5-staff-local-checks) |

**Follow-up on 4f210f54.** BUG-72 Resolved. Original Cycle 5 snapshot retained. Independent retest pending.

## Next review

Verify pipeline assignments, retired route behavior, state conflicts and S47 reconciliation. Keep undecided S31 behavior blocked. Report p50, p95, p99, throughput, errors, recovery and monitoring gaps only after comparable measurements. Link the reviewed cycle and unresolved issues to the system report.
