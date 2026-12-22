# ST-SEC-003 · run-001 · Cycle 5

**BLOCKED · partial read coverage** · 22:32–22:35 · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev c29e8ba1](https://github.com/ankhanhwork/weavelink-project/commit/c29e8ba178c0812dbbb9a83244e848176f3ca592). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

Staff roles checked with independent demo sessions. Expected read decisions matched the observed table below. S51/S55 counts refer to first-page rows. Access-denied pages can return a 200 shell without business rows.

| Read or capability | Sales | Sales Admin | System Admin |
|---|---|---|---|
| S51 Customer accounts | Denied | Denied | 20 rows |
| S52 categories GET | 403 | 200 | 403 |
| S53 catalog GET | 200, 12 published | 200, 12 published | 403 |
| S55 directory | 4 rows | 30 rows | Denied |
| S56 current profile | Opened | Opened | Not exercised |
| Quote list and pricing flag | 200, false | 200, true | 403 |

[Directory checks](../../../02_integration/ST-INT-006_customer-totals/run-001_2026-12-22/result.md). Missing closed user fixture. Dedicated hidden product, cross-assignment, Customer and guest matrix, pricing and paid cancellation decisions remain untested. No write attempts in this run. Complete the matrix with isolated fixtures before marking it passed. Signed out after each role.

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
