# Storefront test report

[Plan](../../test_plan.md) · [System report](../../test_report.md) · [Cases](test_cases.md) · [Defects](bug_report.md)

**Plan revision 2, 2026-12-22.** The [case register](test_cases.md) now describes `dev` `4a17a2ec` with seven new cases, none run. Results below keep the build they ran on; none is a result for the current build. See [Cycle 5](../../test_plan.md#21-cycle-5-the-next-run).

## Evidence index

[System history](../../test_report.md#tester-1-baseline) · [Integration matrix](../../test_report.md#integration-review) · [Historical cases](test_cases.md#tester-1-procedures) · [R6-1 results](test_cases.md#r6-1-history)

- [Historical UI images](05_ui_accessibility/legacy/) require classification by screen and role. Keep fixture images separate from actual UAT claims.
- [Discovery and design integration](02_integration/legacy/) and [Copilot history](test_cases.md#ai-history) supply prior artifacts and case definitions.
- [Local stress run, 15 December 2026](07_performance/stress/SF-PERF-003_storefront-local-stress/run-001_2026-12-15/result.md) at 62da038: first estimate of 30 to 35 users, not reproduced. The [repeat run](07_performance/stress/SF-PERF-003_storefront-local-stress/run-002_2026-12-15/result.md) places degradation between 40 and 50 users, with no failures and recovery confirmed on one laptop.
- [Local load run, 15 December 2026](07_performance/load/SF-PERF-002_storefront-local-load/run-001_2026-12-15/result.md) at c5dc734: 20 staggered users, 1,716 requests, no failures, response p95 126 ms on one laptop. Comparison data only, outside SC-006.
- [Finder run, 31 October 2026](07_performance/load/legacy/mfg04-finder-staging-20261031.json) at 199e8c4d used 50 Published products and concurrency 20. All 1,000 requests returned HTTP 200. API p95 was 245.20 ms. Response-to-panel p95 remains unverified. See [runner](../../../../tools/check_finder_staging.mjs) before planning a local equivalent.

## Tester 1 results

2026-11-10 · localhost · [Shared baseline and limits](../../test_report.md#tester-1-baseline) · [Defect history](bug_report.md#tester-1-history)

| Screen | Status | Actual result | Reference |
|---|---|---|---|
| S01 Home | PASS (chức năng, 360px) / BLOCKED (so mockup) | Link, ảnh, quy trình 6 bước, empty/error state có sẵn; không tràn ngang và không link dưới 24px ở 360px; chưa so mockup S01 bằng mắt | `apps/storefront/src/app/page.tsx` |
| S02 About | PASS / BLOCKED (so mockup) | Thẻ lĩnh vực không còn là link; tiêu đề trang đúng; số liệu nguồn chưa xác nhận lại | `about/page.tsx` |
| S03 Contact | BLOCKED | Chạy đúng, nhưng thiếu link website, nút "Request Design Service" dẫn `/catalog` và có thêm khối "Prepare your inquiry" so với spec; chờ chủ dự án quyết định | `contact/page.tsx` |
| S14 Catalog | PASS | 50/50 sản phẩm, phân trang 20/20/10, bộ lọc có số đếm, thẻ có SKU/Material/Sizes, Finder có SKU, tên từ DB | `catalog-grid.tsx`, `product-finder.tsx`, `catalog-query.ts` |
| S15 Product Detail | PASS (chức năng) / BLOCKED (BUG-08) | Tên và dữ liệu đúng DB; Draft/Hidden/Archived và ID sai → 404 với trang "không có sẵn" và link về catalog; Customize vào đúng công cụ thiết kế; nút "Request design service" còn hiển thị chờ quyết định | `products/[id]/page.tsx`, `not-found.tsx`, `error.tsx` |

## Other historical results

R6-1 · 11 Storefront checks passed. See [shared defects](../staff/bug_report.md#tester-1-history) for cross-site issues. [Copilot](test_cases.md#ai-history) had 6 passes, 27 blocked and one explicitly unexecuted P0. Compare cases had no recorded outcome.

## Current method coverage

| Method | Applicable | Pass | Fail | Blocked | Not run | Evidence and open risks |
|---|---|---|---|---|---|---|
| Automated | 6 | 6 | 0 | 0 | 0 | SF-AUT-001–006 PASS at `b68bc51` (final regression C3-13). Earlier cycles in the history. Shared suites counted under SYS-AUT. Map: [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) |
| Integration | 3 | 2 | 0 | 0 | 1 | SF-INT-001 and SF-INT-002 PASS at `b68bc51` (C3-13). SF-INT-003 (logo print quality) not run. Scripts in [tests/integration/](../../../../tests/integration/) |
| E2E | 4 | 2 | 0 | 0 | 2 | SF-E2E-001 (Guest) and SF-E2E-002 (Customer opens their screens) PASS, hosted Production `main` `67656555`, read-only, 2026-12-21. SF-E2E-003 (vector logo, crop) and SF-E2E-004 (3D mockups) not run |
| UAT | 7 | 7 | 0 | 0 | 0 | [UAT on 2026-12-22](#storefront-uat-on-2026-12-22), local apps. PASS: SF-UAT-001, 003, 004 and 005 at `c3ad2778` (rerun at 22:22 to 22:35), SF-UAT-007 at `ae495c86` (run-002, a member typed the citizen ID), and SF-UAT-006 at `c8a56c52` (run-002, opened BUG-73 and BUG-74 in the contract text). SF-UAT-002 at `c8a56c52` (a member with a real mailbox). Run by an AI agent, 002 and 007 with a member typing; all seven accepted by Quốc Anh (QA) on 2026-12-22. BUG-61 closed by a team decision |
| UI and accessibility | 8 | 1 | 5 | 0 | 2 | Cycle 4 at `8e1c2d7` (2026-12-21, local): SF-UI-003 to 007 FAIL on BUG-25 to BUG-33 ([defects](bug_report.md)); no page scrolls sideways, contrast passes and keyboard reach is complete. SF-UI-008 and 009 not run. SF-UI-001 is N/A pending lead review (S02 removed by the owner on 2026-12-20) and not counted. Scanner: [tools/ui_scan.mjs](../../../../tools/ui_scan.mjs). SF-UI-002 (Thanh) PASS 11/11, hosted Production `main` `5b1b6053`, read-only, 2026-12-21; the Contact screen, cut off on phones in the previous release, now fits |
| Authorization | 2 | 1 | 0 | 0 | 1 | SF-SEC-001 PASS 11/11, hosted Production `main` `67656555`, read-only, 2026-12-21: signed out only. Access between customers is SF-SEC-002, not run |
| Performance | 4 | 3 | 0 | 0 | 1 | SF-PERF-002 and SF-PERF-003 PASS on the local isolated target. SF-PERF-004 is a one-visitor observation of the hosted site. SF-PERF-001 (SC-006) not run |
| Reliability | 3 | 0 | 3 | 0 | 0 | Cycle 4 at `8e1c2d7`: SF-REL-001 to 003 FAIL on BUG-39 and BUG-41 to BUG-44. The server side holds everywhere: 401 on an ended session, no duplicate order or request after drops, double clicks or retries, and bad files never attached. The faults are messages, one misleading retry (BUG-42) and a cancellation rule (BUG-44). SYS-REL-001 is counted under Staff |
| AI | 5 | 0 | 2 | 0 | 3 | Cycle 4 at `8e1c2d7`: SF-AI-001 FAIL, 17/24 automated Copilot P0 checks pass (BUG-45 to BUG-47); SF-AI-002 FAIL (BUG-48: S15 pin lost after sign-in). SF-AI-003 and 004 deferred by the member on 2026-12-21 to save AI credit. The app's Copilot allowance on the current address is 58 of 100, shared by the team. Older Copilot history in the [cases](test_cases.md#ai-history) |
| Monitoring | 2 | 2 | 0 | 0 | 0 | SF-MON-001 and SF-MON-002 PASS on 2026-12-21, local isolated target at merged `dev` `f74f522b`. Shared SYS-MON-001 (logs, request IDs, health) and SYS-MON-002 (stopped app, stored metrics) PASS, in the [Staff register](../staff/test_cases.md). Shared [SYS-MON-003 run-002](../staff/10_monitoring/SYS-MON-003_hosted-sites/run-002_2026-12-22/result.md) PASS on 2026-12-22. All 120 external checks passed and the rehearsal alert cleared. [SYS-MON-004 run-005](../staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-005_2026-12-22/result.md) PASS on Production `91f94c12` (2026-12-22). [BUG-49](bug_report.md#bug-49) returned a transparent PNG (200, 16,554 ms server duration). Peak memory was 237 MB across 101 requests. No 5xx or runtime errors observed during the retest. Continuous monitoring, extended retention and an approved SLO remain open. |

## Storefront UAT on 2026-12-22

Claude Code ran the cases for Quốc Anh (QA) as a buyer would, on local apps from `dev` `477efc14` with the shared class database, 19:48 to 20:05 (+07:00). Outside the release cycles. The agent gathered the evidence. **Quốc Anh accepted all seven latest results on 2026-12-22.** The 6-person UAT on a fixed environment (R10) is still to be done.

| Case | Task | Result |
|---|---|---|
| [SF-UAT-001](04_uat/SF-UAT-001_customer-sign-in/run-001_2026-12-22/result.md) | Sign in, reload, sign out | PASS |
| [SF-UAT-002](04_uat/SF-UAT-002_sign-up-and-password-reset/run-001_2026-12-22/result.md) | Sign up with an emailed code, reset the password | PASS at 23:30, typed by a member with a real mailbox; two observations |
| [SF-UAT-003](04_uat/SF-UAT-003_find-product-and-price/run-001_2026-12-22/result.md) | Guest finds a polo and the price for 60 | PASS |
| [SF-UAT-004](04_uat/SF-UAT-004_design-with-logo/run-001_2026-12-22/result.md) | Logo on the shirt, save, find again | PASS; extra check found BUG-64 |
| [SF-UAT-005](04_uat/SF-UAT-005_ask-dony-to-design/run-001_2026-12-22/result.md) | Ask Dony to design, then cancel | FAIL on one step: missing details poorly shown (BUG-65). [Run-002](04_uat/SF-UAT-005_ask-dony-to-design/run-002_2026-12-22/result.md) after the fix: PASS |
| [SF-UAT-006](04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) | Company order of 50 to Completed | PASS: SO-2026-0132, 3.115.000 + 3.115.000 = 6.230.000 VND. [Run-002](04_uat/SF-UAT-006_company-order-to-completed/run-002_2026-12-22/result.md) on the current build: PASS, SO-2026-0141, 3.490.000 + 3.490.000 = 6.980.000 VND |
| [SF-UAT-007](04_uat/SF-UAT-007_individual-order-and-cancel/run-001_2026-12-22/result.md) | Individual order, then cancel | BLOCKED after the citizen ID rule was checked. [Run-002](04_uat/SF-UAT-007_individual-order-and-cancel/run-002_2026-12-22/result.md) with a member: PASS, SO-2026-0140 cancelled with nothing charged |

- **Works:** a company buyer can go from a search to a finished order, always sees whose turn it is, cannot skip a step, and the amounts agree everywhere.
- **Sample changes:** the Customer's page offers only approve or cancel (BUG-61). The team decided that an unhappy Customer talks to Dony outside the website, so this is not a defect. PRD §6 criterion 2 still describes the old way.
- **Opened:** 1 High (BUG-61), 3 Medium (BUG-62 to BUG-64), 7 Low (BUG-65 to BUG-70, and BUG-71 on Staff).
- **After the run:** BUG-62 to BUG-71 are fixed on `dev-qa-uat-fixes` and passed the [fix check](04_uat/UAT-fix-check_2026-12-22/result.md), done by the same agent. Merged in PR 222; the reviewer has to confirm.
- **Rerun on the current build, 22:22 to 22:35:** `c3ad2778` (`dev` `aa93efa7` plus the logo drag fix, merged afterwards in PR 227). [SF-UAT-001](04_uat/SF-UAT-001_customer-sign-in/run-002_2026-12-22/result.md), [003](04_uat/SF-UAT-003_find-product-and-price/run-002_2026-12-22/result.md), [004](04_uat/SF-UAT-004_design-with-logo/run-002_2026-12-22/result.md) and [005](04_uat/SF-UAT-005_ask-dony-to-design/run-003_2026-12-22/result.md) PASS, no new defect. SF-UAT-007 was finished at 22:49 SF-UAT-006 at 23:02 and SF-UAT-002 at 23:30, both on `c8a56c52`. All seven cases pass on their latest run.
- **Opened by the rerun:** BUG-73 (the contract promises a 100% refund with no fee, the website charges work already done) and BUG-74 (the contract and the order emails carry Dony's old address and phone), both Medium, in the [Staff register](../staff/bug_report.md). Both need an owner answer.
- **Not covered:** phone width, Vietnamese, batch orders, orders without a sample to Completed, Dony-priced quotes, refunds.

## Cycle snapshots

| Cycle, date and SHA | Scope and environment | Attempts and unique outcomes | Changes after fixes | Outstanding defects and limitations | Reviewer and evidence |
|---|---|---|---|---|---|
| Cycle 4 · 2026-12-21 · `8e1c2d7` | Interface and accessibility (SF-UI-001, SF-UI-003 to 007), reliability (SF-REL-001 to 003), AI (SF-AI-001 to 004); local Storefront on the shared class database; AI on n8n `group-b-final` | 12 applicable plus 1 N/A: 0 pass, 10 fail, 2 not run (SF-AI-003, SF-AI-004 deferred to save AI credit); several run-001 attempts were test tool or fixture errors and are kept | None yet | BUG-25 to BUG-33, BUG-39, BUG-41 to BUG-48 open (9 Medium, 9 Low); screenshots with the demo account's personal-looking data kept outside Git | QA (Quốc Anh); [system report](../../test_report.md#cycle-4-update-c4-18) |

## Next review

Verify sign-in, catalog visibility, Finder rendering, draft persistence and customer order state. Report p50, p95, p99, throughput, errors, recovery and monitoring gaps only after comparable measurements. Link the reviewed cycle and unresolved issues to the system report.
