# SF-AUT-004 · run-003 · Design tool, mockups, try-on and background removal

- Cycle / application / test type / method: Cycle 3 local regression / Storefront / Regression / 01_automated
- Requirement and case revision: MFG-05 · S20–S23, S25 (automated unit and boundary level; does not replace UI, UAT or integration acceptance). Case revision 2026-12-17
- Started / finished / time zone / tester: 2026-12-17 15:13:42 to 15:14:26 (+07:00), all automated cases in one sequence. Tester QA (Quốc Anh), executed by an AI agent
- Environment: macOS 27.0.1, Apple M2 (8 cores), 16 GB RAM. Node v24.21.0, npm 11.19.0, TypeScript 5.9.3, Next.js 16.4.6. Installed dependencies reused: `package-lock.json` is unchanged since `7294951`, so `npm ci` was not repeated
- Branch / app SHA / working tree: `dev-qa-cycle3` at `1e977f7` (latest `dev`). Application code clean; uncommitted changes only in `tools/aut_cases.mjs` (mapping of 3 new test files) and QA documents
- Dataset / role: none. `DATABASE_URL`, `SUPABASE_URL` and `RESEND_API_KEY` unset in the shell; database tests mock the pool or use `example.invalid`, so the shared-database migration drift does not affect this run
- Preconditions: both apps built from `1e977f7` in this sequence
- Command or manual procedure: `node tools/aut_cases.mjs --check` (85 files mapped once each), then `node tools/aut_cases.mjs`, which runs only this case's files:
  - [`tests/design-http.test.mjs`](../../../../../../../tests/design-http.test.mjs)
  - [`tests/design-images.test.mjs`](../../../../../../../tests/design-images.test.mjs)
  - [`tests/design-geometry.test.mjs`](../../../../../../../tests/design-geometry.test.mjs)
  - [`tests/design-template-loading.test.mjs`](../../../../../../../tests/design-template-loading.test.mjs)
  - [`tests/design-journey-client.test.mjs`](../../../../../../../tests/design-journey-client.test.mjs)
  - [`tests/design-model.test.mjs`](../../../../../../../tests/design-model.test.mjs)
  - [`tests/design-print-surface.test.mjs`](../../../../../../../tests/design-print-surface.test.mjs)
  - [`tests/design-calibration.test.mjs`](../../../../../../../tests/design-calibration.test.mjs)
  - [`tests/design-segmentation.test.mjs`](../../../../../../../tests/design-segmentation.test.mjs)
  - [`tests/design-segmentation-http.test.mjs`](../../../../../../../tests/design-segmentation-http.test.mjs)
  - [`tests/design-tryon-http.test.mjs`](../../../../../../../tests/design-tryon-http.test.mjs)
  - [`tests/design-spin-section.test.mjs`](../../../../../../../tests/design-spin-section.test.mjs)
- Previous run / bug / fix reference: [run-002](../run-002_2026-12-16/result.md) PASS at `7294951`. Change under test: everything merged into `dev` since then, including new order, price, sample, contract and design rules
- Outcome and reason: **PASS**. Exit 0

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Exit 0, every test in the 12 file(s) passes | Exit 0. 68 tests, 68 pass, 0 fail | This file |

## Cleanup and final data checks

No data written. Build output stays in the git-ignored `.next` folders.

## Limits, service usage and follow-up

- Counts are node:test tests in these files; one case covers the group.
- Raw logs are not committed (they contain local paths). No Supabase, n8n, Vercel or paid service used.
