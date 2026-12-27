# ST-UAT-005 · run-005 · Cycle 5

**PASS · 23:20–23:23 UTC+7** · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev 9bbd7c8c](https://github.com/ankhanhwork/weavelink-project/commit/9bbd7c8ceb890073ced1d596636ab015eee3cd0a). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

Both roles distinguished a simulated 503 from a real empty or populated history.

From the first List case, opened Quotation and waited for the read. Live 200 responses showed 227 versions as Sales Admin and zero as Sales. Intercepted 503 in each browser showed one error and no false empty state. Retry hit the live endpoint and restored the same counts with no error. Also checked intercepted empty and one-version responses. Interception ended before logout. Only synthetic demo data. Chrome loaded the built Staff site. No business edits. Local session ended with HTTP 401 on the session check.

[Capture 1](Sales-Admin-quote-error.jpg) · [Capture 2](Sales-Admin-quote-retry.jpg) · [Capture 3](Sales-quote-error.jpg) · [Capture 4](Sales-quote-retry.jpg)

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
