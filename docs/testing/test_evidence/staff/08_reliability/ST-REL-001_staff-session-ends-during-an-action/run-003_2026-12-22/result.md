# ST-REL-001 · run-003 · Retest

2026-12-22 · 19:18–19:20 ICT (+07:00) · 65f1fe0e · Thanh / Codex · Windows · outside a release cycle

[MFG-01](../../../../../../spec/specs/spec-MFG-01.md) BR-004; §8 of [S27](../../../../../../spec/screens/S27-admin-sales-pipeline.md), [S37](../../../../../../spec/screens/S37-staff-order-detail.md) · [Previous run](../run-002_2026-12-22/result.md) · [Case register](../../../test_cases.md)

**PASS**. Lead and order warnings and return paths passed with intercepted saves. BUG-40 and BUG-60.

Sales Admin, Edge 159 on localhost:3001, 1440 × 900. Open a cancelled demo order through the retired URL. In the browser supply Confirmed and no batch, open Next step, then sign out using a second tab in the same browser context. Confirm logout 200 and session 401. Intercept Start production and return 401 in the browser before any business POST reaches the server. Expect an unsaved-change warning at login with the exact case return path.

Repeat for a phone edit in the first Pipeline list case. Both sessions ended with 200 and session 401. Each browser caught one save. Both showed the unsaved-change warning and preserved the exact path and query.

[Regression checks](../../../../../../../tests/e2e/staff-accessibility.e2e.mjs) also passed with browser 401 responses. This is a developer check. No real order or lead mutation was submitted and no independent database comparison was made.
