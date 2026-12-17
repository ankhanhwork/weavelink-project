# ST-AUT-006 · run-003 · Analytics reports, exports and AI explanation

- Cycle / application / test type / method: Cycle 3 local regression / Staff / Regression / 01_automated
- Requirement and case revision: MFG-11 · S47 (automated unit and boundary level; does not replace UI, UAT or integration acceptance). Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-17 15:13:42 to 15:14:26 (+07:00), all automated cases in one sequence. Tester QA (Quốc Anh), executed by an AI agent
- Environment: macOS 27.0.1, Apple M2 (8 cores), 16 GB RAM. Node v24.21.0, npm 11.19.0, TypeScript 5.9.3, Next.js 16.4.6. Installed dependencies reused: `package-lock.json` is unchanged since `7294951`, so `npm ci` was not repeated
- Branch / app SHA / working tree: `dev-qa-cycle3` at `1e977f7` (latest `dev`). Application code clean; uncommitted changes only in `tools/aut_cases.mjs` (mapping of 3 new test files) and QA documents
- Dataset / role: none. `DATABASE_URL`, `SUPABASE_URL` and `RESEND_API_KEY` unset in the shell; database tests mock the pool or use `example.invalid`, so the shared-database migration drift does not affect this run
- Preconditions: both apps built from `1e977f7` in this sequence
- Command or manual procedure: `node tools/aut_cases.mjs --check` (85 files mapped once each), then `node tools/aut_cases.mjs`, which runs only this case's files:
  - [`tests/analytics-explain.test.mjs`](../../../../../../../tests/analytics-explain.test.mjs)
  - [`tests/analytics-export-http.test.mjs`](../../../../../../../tests/analytics-export-http.test.mjs)
  - [`tests/analytics-export-request.test.mjs`](../../../../../../../tests/analytics-export-request.test.mjs)
  - [`tests/analytics-export.test.mjs`](../../../../../../../tests/analytics-export.test.mjs)
  - [`tests/analytics-funnel-export.test.mjs`](../../../../../../../tests/analytics-funnel-export.test.mjs)
  - [`tests/analytics-funnel-http.test.mjs`](../../../../../../../tests/analytics-funnel-http.test.mjs)
  - [`tests/analytics-funnel.test.mjs`](../../../../../../../tests/analytics-funnel.test.mjs)
  - [`tests/analytics-http.test.mjs`](../../../../../../../tests/analytics-http.test.mjs)
  - [`tests/analytics-intents-http.test.mjs`](../../../../../../../tests/analytics-intents-http.test.mjs)
  - [`tests/analytics-journey-funnel.test.mjs`](../../../../../../../tests/analytics-journey-funnel.test.mjs)
  - [`tests/analytics-maintenance.test.mjs`](../../../../../../../tests/analytics-maintenance.test.mjs)
  - [`tests/analytics-order-approval.test.mjs`](../../../../../../../tests/analytics-order-approval.test.mjs)
  - [`tests/analytics-overview.test.mjs`](../../../../../../../tests/analytics-overview.test.mjs)
  - [`tests/analytics-records.test.mjs`](../../../../../../../tests/analytics-records.test.mjs)
  - [`tests/analytics-reporting-window.test.mjs`](../../../../../../../tests/analytics-reporting-window.test.mjs)
  - [`tests/analytics-waiting-http.test.mjs`](../../../../../../../tests/analytics-waiting-http.test.mjs)
  - [`tests/analytics-waiting.test.mjs`](../../../../../../../tests/analytics-waiting.test.mjs)
  - [`tests/analytics-worker.test.mjs`](../../../../../../../tests/analytics-worker.test.mjs)
  - [`tests/analytics-xlsx.test.mjs`](../../../../../../../tests/analytics-xlsx.test.mjs)
- Previous run / bug / fix reference: [run-002](../run-002_2026-12-16/result.md) PASS at `7294951`. Change under test: everything merged into `dev` since then, including new order, price, sample, contract and design rules
- Outcome and reason: **PASS**. Exit 0

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Exit 0, every test in the 19 file(s) passes | Exit 0. 105 tests, 105 pass, 0 fail | This file |

## Cleanup and final data checks

No data written. Build output stays in the git-ignored `.next` folders.

## Limits, service usage and follow-up

- Counts are node:test tests in these files; one case covers the group.
- Raw logs are not committed (they contain local paths). No Supabase, n8n, Vercel or paid service used.
