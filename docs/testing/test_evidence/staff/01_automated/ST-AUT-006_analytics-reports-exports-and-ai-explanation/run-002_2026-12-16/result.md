# ST-AUT-006 · run-002 · Analytics reports, exports and AI explanation

- Cycle / application / test type / method: Cycle 2 local regression / Staff / Regression / 01_automated
- Requirement and case revision: MFG-11 · S47 (automated unit and boundary level; does not replace UI, UAT or integration acceptance). Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-16 22:48:08 to 22:48:38 (+07:00), all automated cases in one sequence. Tester QA (Quốc Anh), executed by an AI agent
- Environment: macOS 27.0.1, Apple M2 (8 cores), 16 GB RAM. Node v24.21.0, npm 11.19.0, TypeScript 5.9.3, Next.js 16.4.6. Dependencies reinstalled with `npm ci` for this run
- Branch / app SHA / working tree: `dev-qa-aut-rerun` at `7294951` (latest `dev`), clean working tree
- Dataset / role: none. `DATABASE_URL`, `SUPABASE_URL` and `RESEND_API_KEY` unset in the shell; database tests mock the pool or use `example.invalid`, so the shared-database migration drift does not affect this run
- Preconditions: both apps built from `7294951` in this sequence
- Command or manual procedure: `node tools/aut_cases.mjs --check` (82 files mapped once each), then `node tools/aut_cases.mjs`, which runs only this case's files:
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
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-15/result.md) PASS at `07b9a1b`
- Outcome and reason: **PASS**. Exit 0

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Exit 0, every test in the 19 file(s) passes | Exit 0. 105 tests, 105 pass, 0 fail | This file |

## Cleanup and final data checks

No data written. Build output stays in the git-ignored `.next` folders.

## Limits, service usage and follow-up

- Counts are node:test tests in these files; one case covers the group.
- Raw logs are not committed (they contain local paths). No Supabase, n8n, Vercel or paid service used.
