# ST-UAT-002 · run-003 · Cycle 5

**PASS · 23:22–23:23 UTC+7** · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev 9bbd7c8c](https://github.com/ankhanhwork/weavelink-project/commit/9bbd7c8ceb890073ced1d596636ab015eee3cd0a). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

Sales saw only the assigned workspace, read-only products and contracts.

Login opened the Sales board with two cards, no Add lead or Lead In. The old Orders link returned 307 then 200 with three list entries and zero assignment controls. Case back navigation restored the list. Twelve products, all Published. Unknown SKU returned zero, known SKU one. Detail showed no write buttons or unit cost. Four templates, no editing links, one contract. Only synthetic demo data. Chrome loaded the built Staff site. No business edits. Local session ended with HTTP 401 on the session check.

[Capture 1](Sales-01-board.jpg) · [Capture 2](Sales-03-products.jpg) · [Capture 3](Sales-04-contracts.jpg) · [Capture 4](Sales-06-logout.jpg)

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
