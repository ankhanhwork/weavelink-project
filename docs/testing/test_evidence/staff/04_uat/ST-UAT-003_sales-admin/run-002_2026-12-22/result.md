# ST-UAT-003 · run-002 · Cycle 5

**PASS · Sales Admin** · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev c29e8ba1](https://github.com/ankhanhwork/weavelink-project/commit/c29e8ba178c0812dbbb9a83244e848176f3ca592). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

Initial checks started at 22:22. The first locator selected the Contracts heading. A retry encountered HTTP 429. After the limit expired the test selected the actual tab and checked its URL and rows. See the cycle summary for timing. Staff demo data only, no business changes. Identifying fields are masked. [Earlier run](../run-001_2026-12-22/result.md).

| Task | Expected result observed | Evidence |
|---|---|---|
| Sign in and inspect Pipeline | Admin board with 16 cards, Lead In and Add lead. | [Step 1](Sales-Admin-01-board.jpg) |
| Open the old Orders URL, open a case and return | 307 followed by 200 at /admin/pipeline?view=list. Five case tabs. The breadcrumb restored all 20 first-page rows and the URL. | [Step 2](Sales-Admin-02-list.jpg) |
| Review Products | 20 rows and Create product. | [Step 3](Sales-Admin-03-products.jpg) |
| Search with an unmatched token, then the first SKU | Zero matches with an empty state, then exactly one matching SKU. | [Step 4](Sales-Admin-03-empty.jpg) |
| Open contract templates | Nine rows with creation and editing controls. | [Step 5](Sales-Admin-04-templates.jpg) |
| Select the Contracts tab | Selected tab confirmed by URL. Seven headers, 20 rows and no alert. | [Step 6](Sales-Admin-04-contracts.jpg) |
| Open Payments | 20 transactions on the first page and no alert. | [Step 7](Sales-Admin-05-payments.jpg) |
| Open Analytics | Apply and Clear filters appeared. No alert. | [Step 8](Sales-Admin-05-analytics.jpg) |
| Sign out | Staff login appeared. The session endpoint returned 401. | [Step 9](Sales-Admin-06-logout.jpg) |

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
