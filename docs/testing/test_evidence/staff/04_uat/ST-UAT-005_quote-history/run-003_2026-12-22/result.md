# ST-UAT-005 · run-003 · Production quotation history

**PASS for developer retest. Independent acceptance pending.** 22 December 2026, 17:55–17:58 ICT. Thanh / Codex via Playwright and Edge 159.0.4402.72 on Windows. English, 1440 × 900. Demo Sales and Sales Admin, fresh contexts on [Staff Production](https://weavelink-staff.vercel.app/).

[Initial 503](../run-001_2026-12-22/result.md) · [Database retest](../run-002_2026-12-22/result.md) · [BUG-50](../../../bug_report.md#bug-50) · [Production run](../../../03_e2e/ST-E2E-004_production-release/run-001_2026-12-22/result.md)

UI fix `23781c89` and recorded database migration `20261222090315`. [PR #205](https://github.com/ankhanhwork/weavelink-project/pull/205) merged to main at `91f94c12`. GitHub's Vercel Staff status for this commit reported success before the first request. The deployed UI exposed the new error and Retry path. The page itself does not expose a commit identifier.

| Step | Expected | Observed | Evidence |
|---|---|---|---|
| 1. Sales opens Orders, then the first case and Quotation | Empty only after a successful empty read | HTTP 200, zero versions, no version panel and the empty message. Browser Back restored three rows. | [Empty history](../../../03_e2e/ST-E2E-004_production-release/run-001_2026-12-22/50_empty.png) · [List](../../../03_e2e/ST-E2E-004_production-release/run-001_2026-12-22/52_back_to_list.png) |
| 2. Sales Admin repeats with the first history request intercepted in the browser | An unavailable read must be visibly different from an empty result | A simulated 503 showed “Could not load quote history” and Retry. No server outage was induced. | [Alert](../../../03_e2e/ST-E2E-004_production-release/run-001_2026-12-22/50_history_error.png) |
| 3. Select Retry without interception | Read the actual history and display the returned versions | Real HTTP 200. All 210 versions rendered. | [First panel](../../../03_e2e/ST-E2E-004_production-release/run-001_2026-12-22/50_history_recovered.png) |
| 4. Logout in each role | Session no longer authorized | Both logout calls returned 200. Both subsequent session reads returned 401. | Recorded browser response statuses |

The failure was simulated only in the first Sales Admin history read. No quote, price, account or order was changed. The same observations are referenced in ST-E2E-004. Count this as one retest of the existing UAT case.
