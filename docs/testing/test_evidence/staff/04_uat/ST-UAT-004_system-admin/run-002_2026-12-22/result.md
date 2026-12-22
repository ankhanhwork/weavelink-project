# ST-UAT-004 · run-002 · Cycle 5

**PASS · System Admin** · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev c29e8ba1](https://github.com/ankhanhwork/weavelink-project/commit/c29e8ba178c0812dbbb9a83244e848176f3ca592). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

A first login wait timed out. The next login received 429. The successful run started at 22:32. See the cycle summary for timing. Staff demo data only, no business changes. Identifying fields are masked. [Earlier run](../run-001_2026-12-22/result.md).

| Task | Expected result observed | Evidence |
|---|---|---|
| Sign in as System Admin | Landed on Staff accounts with nine employees. | [Step 1](System-Admin-01-staff.jpg) |
| Filter by Sales | Four matches. Two had Sales alone and two combined Sales with two other roles. Checking for equality of the entire cell initially missed both multi-role employees. | [Step 2](System-Admin-02-memberships.jpg) |
| Open Add employee | Employee details, work email and role selection appeared. No invitation sent. | [Step 3](System-Admin-03-invite.jpg) |
| Open Customer accounts | 20 rows on the first page, no row action buttons. | [Step 4](System-Admin-04-table.jpg) |
| Review system logs | Five rows, Clear filters and no alert. | [Step 5](System-Admin-05-table.jpg) |
| Sign out | Staff login appeared. The session endpoint returned 401. | [Step 6](System-Admin-06-logout.jpg) |

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
