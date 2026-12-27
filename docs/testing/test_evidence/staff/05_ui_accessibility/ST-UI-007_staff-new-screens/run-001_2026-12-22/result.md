# ST-UI-007 · run-001 · Cycle 5

**FAIL · BUG-72** · 22:33–22:35 · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev c29e8ba1](https://github.com/ankhanhwork/weavelink-project/commit/c29e8ba178c0812dbbb9a83244e848176f3ca592). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

Open the first Sales Admin case from Pipeline List. In Design service, inspect the eighth Design requests row. [S54](../../../../../../spec/screens/S54-sales-case-page.md) requires a 24 px pointer target. The request button measured **104 × 16 px** at both widths. The nearest controls left only a 20.8 px safe diameter. The selector was `li:nth-child(8) > .cd-drow > .cd-open`. A second signed-in run repeated both measurements and axe findings. [Measurements](measurements.json).

Each screen used 1440 × 900 and 360 × 800, a 22-Tab sample from the page start and axe-core 4.14.1 (WCAG A/AA through 2.2). The table counts visible focus stops in main, including repeat stops. The page never overflowed horizontally. No other automated violations were reported. The sample does not cover every keyboard path, color or browser.

| Role | Screen and viewport width | Page width | Visible focus / sampled | axe |
|---|---|---|---|---|
| Sales | S53 1440 | 1440 | 11/11 | Clear |
| Sales | S53 360 | 360 | 11/11 | Clear |
| Sales | S55 1440 | 1440 | 10/10 | Clear |
| Sales | S55 360 | 360 | 10/10 | Clear |
| Sales | S56 1440 | 1440 | 2/2 | Clear |
| Sales | S56 360 | 360 | 2/2 | Clear |
| Sales | S54 1440 | 1440 | 11/11 | Clear |
| Sales | S54 360 | 360 | 11/11 | Clear |
| Sales Admin | S46-board 1440 | 1440 | 9/9 | Clear |
| Sales Admin | S46-board 360 | 360 | 9/9 | Clear |
| Sales Admin | S46-batch 1440 | 1440 | 9/9 | Clear |
| Sales Admin | S46-batch 360 | 360 | 9/9 | Clear |
| Sales Admin | S52 1440 | 1440 | 9/9 | Clear |
| Sales Admin | S52 360 | 360 | 9/9 | Clear |
| Sales Admin | S57 1440 | 1440 | 9/9 | Clear |
| Sales Admin | S57 360 | 360 | 9/9 | Clear |
| Sales Admin | S55 1440 | 1440 | 9/9 | Clear |
| Sales Admin | S55 360 | 360 | 9/9 | Clear |
| Sales Admin | S56 1440 | 1440 | 2/2 | Clear |
| Sales Admin | S56 360 | 360 | 2/2 | Clear |
| Sales Admin | S54 1440 | 1440 | 9/9 | FAIL · target-size |
| Sales Admin | S54 360 | 360 | 9/9 | FAIL · target-size |

Masked layout samples, with the two failing views first. The JSON records actual sizes before masking.

[button-1440.jpg](button-1440.jpg) · [button-360.jpg](button-360.jpg) · [Sales-Admin-S46-board-1440.jpg](Sales-Admin-S46-board-1440.jpg) · [Sales-Admin-S46-batch-360.jpg](Sales-Admin-S46-batch-360.jpg) · [Sales-Admin-S52-1440.jpg](Sales-Admin-S52-1440.jpg) · [Sales-S53-1440.jpg](Sales-S53-1440.jpg) · [Sales-S54-360.jpg](Sales-S54-360.jpg) · [Sales-S55-1440.jpg](Sales-S55-1440.jpg) · [Sales-S56-360.jpg](Sales-S56-360.jpg) · [Sales-Admin-S57-1440.jpg](Sales-Admin-S57-1440.jpg)

Both demo roles signed out. No business edits. Retest after increasing button height and spacing, including the last visible row above Show all.

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
