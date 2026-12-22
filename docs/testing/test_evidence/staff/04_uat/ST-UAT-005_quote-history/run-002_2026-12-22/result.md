# ST-UAT-005 · run-002 · Quote history after the database update

- Retest of [run-001](../run-001_2026-12-22/result.md), BUG-50, S54 §§4 and 8. Case revision 1. Codex for Thanh, 2026-12-22 (+07:00).
- [Staff Production](https://weavelink-staff.vercel.app/) 16:04:04–16:05:32, deployed app SHA unconfirmed. Windows Edge 159.0.4402.72, 1440 × 900, English, fresh demo sessions.
- Local Staff build on `dev-thanh-fix-quote-history` based on `5c1a8a66`, uncommitted changes. [Playwright regression](../../../../../../../tests/e2e/quote-history.e2e.mjs) completed by 16:10:52.
- **PASS for hosted reads and local failure recovery.** Hosted recovery under a future 503 still needs deployment and independent verification.

## Hosted retest

Sign in, open `/admin/orders`, choose the first case in List, select Quotation, compare the number of versions with the per-lead response, then sign out. The browser allowed only reads and authentication. No customer, order or pricing changes.

| Role | Expected | Observed | Evidence |
|---|---|---|---|
| Sales | Successful history, matching count | HTTP 200, zero versions. Empty message, no alert. Logout confirmed by session 401. | [List](sales_01_list.png) · [Tab](sales_02_action.png) · [Result](sales_03_outcome.png) · [Logout](2_04_logout.png) |
| Sales Admin | Successful history, matching count | HTTP 200, 210 versions and 210 displayed panels. No empty message or alert. Logout confirmed by session 401. | [List](admin_01_list.png) · [Tab](admin_02_action.png) · [Result](admin_03_outcome.png) · [Logout](3_04_logout.png) |

The first admin navigation exceeded a nine-second browser wait after the list response arrived. That session signed out. The retry waited for DOM readiness and completed. Only counts and cropped UI were retained. No independent review of individual quote amounts.

## Local failure recovery

On the built Staff app at localhost:3001, set `RUN_QUOTE_HISTORY=1` and `PLAYWRIGHT_CHANNEL=msedge`, then run `npm run test:e2e -- quote-history --reporter=list`. The test replaces only the history read. Use the class demo roles with an existing case and no attached order in the first row.

The initial dev server kept reloading the page. Two attempts timed out before the assertion, the first also timed out on logout. On the production build before the UI fix, the 503 alert assertion failed. After the fix, both roles passed (2/2). A simulated 503 showed the alert and Retry without the empty message. Retry with a successful empty response cleared the alert. A populated response displayed the synthetic price of 1,200,000 VND. Both test sessions signed out. No failure was injected into Production.
