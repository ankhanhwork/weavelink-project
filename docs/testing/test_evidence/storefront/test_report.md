# Storefront test report

[Plan](../../test_plan.md) · [System report](../../test_report.md) · [Cases](test_cases.md) · [Defects](bug_report.md)

**Draft.** Owner, cycle, application SHA, dataset, role set and browser matrix pending. No current runs. Review the historical sources before freezing coverage.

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
| Integration | 2 | 2 | 0 | 0 | 0 | SF-INT-001 and SF-INT-002 PASS at `b68bc51` (C3-13). Scripts in [tests/integration/](../../../../tests/integration/) |
| E2E | 2 | 2 | 0 | 0 | 0 | SF-E2E-001 (Guest) and SF-E2E-002 (Customer opens their screens) PASS, hosted Production `main` `67656555`, read-only, 2026-12-21. Ordering, paying and approving are not covered on the hosted site |
| UAT | Pending | — | — | — | — | Awaiting baseline |
| UI and accessibility | 6 | 1 | 5 | 0 | 0 | Cycle 4 at `8e1c2d7` (2026-12-21, local): SF-UI-003 to 007 FAIL on BUG-25 to BUG-33 ([defects](bug_report.md)); no page scrolls sideways, contrast passes and keyboard reach is complete. SF-UI-001 is N/A pending lead review (S02 removed by the owner on 2026-12-20) and not counted. Scanner: [tools/ui_scan.mjs](../../../../tools/ui_scan.mjs). SF-UI-002 (Thanh) PASS 11/11, hosted Production `main` `5b1b6053`, read-only, 2026-12-21; the Contact screen, cut off on phones in the previous release, now fits |
| Authorization | 1 | 1 | 0 | 0 | 0 | SF-SEC-001 PASS 11/11, hosted Production `main` `67656555`, read-only, 2026-12-21: signed out only. Access between customers is not covered |
| Performance | 4 | 3 | 0 | 0 | 1 | SF-PERF-002 and SF-PERF-003 PASS on the local isolated target. SF-PERF-004 is a one-visitor observation of the hosted site. SF-PERF-001 (SC-006) not run |
| Reliability | 3 | 0 | 3 | 0 | 0 | Cycle 4 at `8e1c2d7`: SF-REL-001 to 003 FAIL on BUG-39 and BUG-41 to BUG-44. The server side holds everywhere: 401 on an ended session, no duplicate order or request after drops, double clicks or retries, and bad files never attached. The faults are messages, one misleading retry (BUG-42) and a cancellation rule (BUG-44). SYS-REL-001 is counted under Staff |
| AI | 4 | 0 | 2 | 0 | 2 | Cycle 4 at `8e1c2d7`: SF-AI-001 FAIL, 17/24 automated Copilot P0 checks pass (BUG-45 to BUG-47); SF-AI-002 FAIL (BUG-48: S15 pin lost after sign-in). SF-AI-003 and 004 deferred by the member on 2026-12-21 to save AI credit. The app's Copilot allowance on the current address is 58 of 100, shared by the team. Older Copilot history in the [cases](test_cases.md#ai-history) |
| Monitoring | 2 | 2 | 0 | 0 | 0 | SF-MON-001 and SF-MON-002 PASS on 2026-12-21, local isolated target at merged `dev` `f74f522b`. Shared SYS-MON-001 (logs, request IDs, health) and SYS-MON-002 (stopped app, stored metrics) PASS, in the [Staff register](../staff/test_cases.md). Shared SYS-MON-003 (both hosted sites watched from outside) PASS. [SYS-MON-004 run-004](../staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-004_2026-12-22/result.md) FAIL on Production (2026-12-22). The café polo question received an answer. All 10 Copilot POSTs succeeded. The only 5xx in 188 requests came from subject segmentation ([BUG-49](bug_report.md#bug-49)). Not covered: continuous hosted monitoring, 30-day retention over time, an approved SLO |

## Cycle snapshots

| Cycle, date and SHA | Scope and environment | Attempts and unique outcomes | Changes after fixes | Outstanding defects and limitations | Reviewer and evidence |
|---|---|---|---|---|---|
| Cycle 4 · 2026-12-21 · `8e1c2d7` | Interface and accessibility (SF-UI-001, SF-UI-003 to 007), reliability (SF-REL-001 to 003), AI (SF-AI-001 to 004); local Storefront on the shared class database; AI on n8n `group-b-final` | 12 applicable plus 1 N/A: 0 pass, 10 fail, 2 not run (SF-AI-003, SF-AI-004 deferred to save AI credit); several run-001 attempts were test tool or fixture errors and are kept | None yet | BUG-25 to BUG-33, BUG-39, BUG-41 to BUG-48 open (9 Medium, 9 Low); screenshots with the demo account's personal-looking data kept outside Git | QA (Quốc Anh); [system report](../../test_report.md#cycle-4-update-c4-18) |

## Next review

Verify sign-in, catalog visibility, Finder rendering, draft persistence and customer order state. Report p50, p95, p99, throughput, errors, recovery and monitoring gaps only after comparable measurements. Link the reviewed cycle and unresolved issues to the system report.
