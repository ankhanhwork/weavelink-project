# Staff test report

[Plan](../../test_plan.md) · [System report](../../test_report.md) · [Cases](test_cases.md) · [Defects](bug_report.md)

**Draft.** Owner, cycle, application SHA, dataset, role set and browser matrix pending. No current runs. Review the historical sources before freezing coverage.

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
| Automated | 9 | 9 | 0 | 0 | 0 | ST-AUT-001–009 PASS at `b68bc51` (C3-13); shared SYS-AUT-001–005 PASS, 457/457 tests. The known Staff build warning (`product-images.ts:65`) remains. Map: [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) |
| Integration | 4 | 4 | 0 | 0 | 0 | ST-INT-001 to 004 PASS at `b68bc51` (C3-13). Shared SYS-INT-001 to 003 PASS there too. Scripts in [tests/integration/](../../../../tests/integration/) |
| E2E | 2 | 0 | 1 | 0 | 1 | ST-E2E-001 (Sales Admin) FAIL by a script error, hosted Production `main` `67656555`, read-only, 2026-12-21; needs a retest. ST-E2E-002 (Sales) not run. Shared cases, counted under SYS: SYS-E2E-001 and SYS-E2E-002 PASS at `b68bc51` (C3-13). Scripts in [tests/e2e/](../../../../tests/e2e/) |
| UAT | Pending | — | — | — | — | Awaiting baseline |
| UI and accessibility | 6 | 2 | 3 | 0 | 1 | Cycle 4 at `8e1c2d7` (2026-12-21, local): ST-UI-006 PASS; ST-UI-002 to ST-UI-004 FAIL on BUG-34 to BUG-38 ([defects](bug_report.md)); ST-UI-005 not run, waiting for the lead (System Admin scope). Staff pages with customer data are scanned with `--private`. ST-UI-001 (Thanh) PASS 5/5, hosted Production `main` `67656555`, read-only, 2026-12-21: sign-in screens only |
| Authorization | 2 | 2 | 0 | 0 | 0 | ST-SEC-002 (signed out) PASS 21/21, hosted Production `main` `67656555`, read-only, 2026-12-21. ST-SEC-001 PASS 22/22 at `b68bc51`: two Sales users cannot see or change each other's customer, nor a lead without an owner. Other roles are covered only by refusals inside the integration cases |
| Performance | 1 | 1 | 0 | 0 | 0 | ST-PERF-001 is a one-visitor observation of the hosted sign-in screens. No load test of Staff is recorded |
| Reliability | 3 | 2 | 1 | 0 | 0 | Cycle 4 at `8e1c2d7`: ST-REL-001 FAIL on BUG-40 (no reason shown at sign-in); the save is refused and nothing is written. ST-REL-002 PASS (refresh failures keep unsaved input; a colleague's change gives a version conflict). SYS-REL-001 PASS (AI down: safe messages, Must path unaffected) |
| AI | 1 | 0 | 0 | 0 | 1 | ST-AI-001 written, not run; deferred by the member on 2026-12-21 to save AI credit |
| Monitoring | 2 | 2 | 0 | 0 | 0 | ST-MON-001 and ST-MON-002 PASS on 2026-12-21, local isolated target at merged `dev` `f74f522b`. Shared SYS-MON-001 (logs, request IDs, health) and SYS-MON-002 (stopped app, stored metrics) PASS. SYS-MON-003 (both hosted sites watched from outside) PASS. [SYS-MON-004 run-004](10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-004_2026-12-22/result.md) FAIL on Production (2026-12-22) due to a Storefront segmentation 503 ([BUG-49](../storefront/bug_report.md#bug-49)). Staff had no 5xx in 257 requests. The contracts API returned the expected 403, the loading text cleared and the customer cancellation notice appeared. Five product image reads returned 404. Not covered: continuous hosted monitoring, 30-day retention over time, an approved SLO |

## Cycle snapshots

| Cycle, date and SHA | Scope and environment | Attempts and unique outcomes | Changes after fixes | Outstanding defects and limitations | Reviewer and evidence |
|---|---|---|---|---|---|
| Cycle 4 · 2026-12-21 · `8e1c2d7` | Interface and accessibility (ST-UI-002 to 006), reliability (ST-REL-001, ST-REL-002, SYS-REL-001), AI (ST-AI-001); local Staff on the shared class database | 9 applicable: 3 pass (ST-UI-006, ST-REL-002, SYS-REL-001), 4 fail, 2 not run (ST-UI-005 waits for the lead; ST-AI-001 deferred to save AI credit) | None yet | BUG-34 to BUG-38 and BUG-40 open (1 Medium, 5 Low); pages with customer data scanned with `--private`, screenshots outside Git | QA (Quốc Anh); [system report](../../test_report.md#cycle-4-update-c4-18) |

## Next review

Verify pipeline assignments, retired route behavior, state conflicts and S47 reconciliation. Keep undecided S31 behavior blocked. Report p50, p95, p99, throughput, errors, recovery and monitoring gaps only after comparable measurements. Link the reviewed cycle and unresolved issues to the system report.
