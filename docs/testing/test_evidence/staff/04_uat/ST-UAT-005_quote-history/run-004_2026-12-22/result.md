# ST-UAT-005 · run-004 · Cycle 5

**PASS** · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev c29e8ba1](https://github.com/ankhanhwork/weavelink-project/commit/c29e8ba178c0812dbbb9a83244e848176f3ca592). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

[Original failure](../run-001_2026-12-22/result.md) · [Previous retest](../run-003_2026-12-22/result.md) · BUG-50 · fix 23781c89

Open the first List case, choose Quotation, distinguish unavailable and empty history, and retry. The browser supplied the initial 503. Retry read the real local application endpoint. Controlled responses then exercised both valid display states using the fixtures from [quote-history](../../../../../../../tests/e2e/quote-history.e2e.mjs). The checks ran within each existing demo session.

| Check | Sales | Sales Admin |
|---|---|---|
| 503 shows error and Retry without empty text | [Alert](Sales-quote-error.jpg) | [Alert](Sales-Admin-quote-error.jpg) |
| Retry clears alert | [200, 0 versions and empty text](Sales-quote-retry.jpg) | [200, 222 of 222 rendered](Sales-Admin-quote-retry.jpg) |
| Simulated empty 200 | [Empty](Sales-quote-empty.jpg) | [Empty](Sales-Admin-quote-empty.jpg) |
| Simulated one version | [1,200,000 VND](Sales-quote-version.jpg) | [1,200,000 VND](Sales-Admin-quote-version.jpg) |

The first Sales pass missed the network event. The repeat attached the listener before Retry. Both sessions signed out. No quote or price was changed.

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
