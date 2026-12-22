# ST-UAT-001 · run-003 · Cycle 5

**PASS · 23:20 UTC+7** · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev 9bbd7c8c](https://github.com/ankhanhwork/weavelink-project/commit/9bbd7c8ceb890073ced1d596636ab015eee3cd0a). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

Signed-out Orders visit reached Staff login without protected content.

Opened /admin/orders in a fresh browser context. Expected login before data. Found the login form at /staff/login, zero table rows and zero board cards. Closed the guest context.

[Capture 1](Guest-01-login.jpg)

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
