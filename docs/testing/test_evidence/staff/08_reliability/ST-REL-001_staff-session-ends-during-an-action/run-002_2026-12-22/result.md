# ST-REL-001 · run-002 · Regression

2026-12-22 · 19:16 ICT (+07:00) · cb1185bc + interim UI fixes · Thanh / Codex · Windows · outside a release cycle

[MFG-01](../../../../../../spec/specs/spec-MFG-01.md) BR-004; §8 of [S27](../../../../../../spec/screens/S27-admin-sales-pipeline.md), [S37](../../../../../../spec/screens/S37-staff-order-detail.md) · [Previous run](../run-001_2026-12-21/result.md) · [Case register](../../../test_cases.md)

**FAIL**. Order action lacked the expired-session warning. BUG-60.

Sales Admin, Edge 159 on localhost:3001, 1440 × 900. Open a cancelled demo order through the retired URL. In the browser supply Confirmed and no batch, open Next step, then sign out using a second tab in the same browser context. Confirm logout 200 and session 401. Intercept Start production and return 401 in the browser before any business POST reaches the server. Expect an unsaved-change warning at login with the exact case return path.

Observed one intercepted action, no redirect, no warning and no return path. The intercepted response contained the normal sign-in error. No shared order changed.
