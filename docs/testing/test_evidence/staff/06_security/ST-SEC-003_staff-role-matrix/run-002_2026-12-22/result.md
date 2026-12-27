# ST-SEC-003 · run-002 · Cycle 5

**BLOCKED · 23:20–23:34 UTC+7** · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev 9bbd7c8c](https://github.com/ankhanhwork/weavelink-project/commit/9bbd7c8ceb890073ced1d596636ab015eee3cd0a). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

Guest and Customer isolation and the out-of-assignment 404 passed. The complete role and mutation matrix is still pending.

[Earlier partial run](../run-001_2026-12-22/result.md). Production-mode localhost builds only. Guest and Customer received login on Staff S51, S52, S53 and directory routes. Customer also reached login on the Staff profile. No protected data.

| Role | Categories | Sales catalog | Quotes / can price |
|---|---|---|---|
| Guest | 401 | 401 | 401 |
| Customer | 401 | 401 | 401 |
| Sales | 403 | 200, 12 published | 200, false |
| Sales Admin | 200 | 200, 12 published | 200, true |
| System Admin | 403 | 403 | 403 |

Sales directory showed three linked records. A demo profile from the Admin directory outside that list returned 404 and no KPI. Initial integration login fixture returned 401. Repeated with the demo Sales role from the guide. The original selector waited for a main element on the 404 page. Recheck used response status and body. Closed filter returned zero accounts. The masked SQL projection passed its unit test but the closed-account UI still lacks a fixture. A known Hidden product, live pricing decisions and confirmation of a paid cancellation need isolated fixtures. No business data modified. Sessions ended.

[Capture 1](System-Admin-status-Closed.jpg)

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
