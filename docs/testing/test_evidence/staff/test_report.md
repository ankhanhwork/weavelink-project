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
| Automated | 8 | 8 | 0 | 0 | 0 | ST-AUT-001 (typecheck, build) and ST-AUT-002–008 (191 tests) at 07b9a1b. Shared SYS-AUT-001 (whole suite) PASS on retest, run-001 FAIL kept (stale build); SYS-AUT-002–005 (82 tests) PASS. Map: [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) |
| Integration | 3 | 3 | 0 | 0 | 0 | ST-INT-001 (S47 KPIs against an independent SQL oracle) PASS; ST-INT-003 PASS; ST-INT-002 PASS on retest 2026-12-16 (run-001 BLOCKED kept) and on regression run-003 (app = dev e773c5e), which also covers a Sales seeing its own lead. Shared SYS-INT-001 PASS on retest (run-001 FAIL kept: test error). Scripts in [tests/integration/](../../../../tests/integration/) |
| E2E | Pending | — | — | — | — | Awaiting baseline |
| UAT | Pending | — | — | — | — | Awaiting baseline |
| UI and accessibility | Pending | — | — | — | — | Awaiting baseline |
| Authorization | Pending | — | — | — | — | Awaiting baseline |
| Performance | Pending | — | — | — | — | Awaiting baseline |
| Reliability | Pending | — | — | — | — | Awaiting baseline |
| AI | Pending | — | — | — | — | Awaiting baseline |
| Monitoring | Pending | — | — | — | — | Awaiting baseline |

## Cycle snapshots

| Cycle, date and SHA | Scope and environment | Attempts and unique outcomes | Changes after fixes | Outstanding defects and limitations | Reviewer and evidence |
|---|---|---|---|---|---|

## Next review

Verify pipeline assignments, retired route behavior, state conflicts and S47 reconciliation. Keep undecided S31 behavior blocked. Report p50, p95, p99, throughput, errors, recovery and monitoring gaps only after comparable measurements. Link the reviewed cycle and unresolved issues to the system report.
