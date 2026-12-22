# ST-UI-007 · run-002 · Cycle 5

**PASS · BUG-72 developer retest** · 22 December 2026, 22:42–22:45 UTC+7 · Thanh / Codex · localhost:3001, production build of [4f210f54](https://github.com/ankhanhwork/weavelink-project/commit/4f210f54). Windows 11, Chrome 159.0.8154.113, Playwright 1.65.2 and axe-core 4.14.1. [Initial failure](../run-001_2026-12-22/result.md) · [S54](../../../../../../spec/screens/S54-sales-case-page.md) · [Regression test](https://github.com/ankhanhwork/weavelink-project/blob/a9e8177e/tests/e2e/staff-accessibility.e2e.mjs)

The request button's zero minimum height allowed a 16 px target. Its scoped minimum is now 28 px. Open a Sales Admin lead with more than eight design requests, select Design service and use the eighth button just above Show all. Expect both dimensions to be at least 24 px.

| Check | 360 × 800 | 1440 × 900 |
|---|---|---|
| First eight targets | [104 × 28 px](Sales-Admin-fixed-360.jpg) | [104 × 28 px](Sales-Admin-fixed-1440.jpg) |
| Toggle with click, Enter and Space | PASS | PASS |
| Expand and collapse all | 36 rows, minimum 28 px, back to 8 | 36 rows, minimum 28 px, back to 8 |
| Page width and axe target-size errors | 360 px, zero | 1440 px, zero |

[Measurements](measurements.json) record the 22 original screen/role/width checks plus both design-tab checks and the targeted measurements. No axe A/AA findings or page overflow. Sampled keyboard focus only. Screenshots mask business data. All demo sessions signed out.

The first attempt found Order selected on a different first row. A second fixture lookup omitted the cases parameter. Neither exercised the target. The final test selects a populated case through the Pipeline list API. It passed, as did the adjacent Sales Admin scrolling and expiry test. Staff built 53/53 pages with the existing image tracing warning. Repository tests passed 562/562. Only the test harness changed after the app build. No business writes or workflows. Independent retest pending.

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
