# SF-AUT-004 · run-001 · Design tool, mockups, try-on and background removal

- Cycle / application / test type / method: Cycle 1 local baseline / Storefront / Initial / 01_automated
- Requirement and case revision: MFG-05 · S20–S23, S25 (automated unit and boundary level; does not replace UI, UAT or integration acceptance). Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-15 22:48:12 to 22:48:23 (+07:00), all 16 cases in one sequence. Tester QA (Quốc Anh), executed by an AI agent
- Environment: macOS 27.0.1, Apple M2 (8 cores), 16 GB RAM. Node v24.21.0, npm 11.19.0, TypeScript 5.9.3, Next.js 16.4.6, locked dependencies
- Branch / app SHA / test script SHA / working tree: `dev-qa-test-automation` at `07b9a1b` (latest `dev`). Runner [`tools/aut_cases.mjs`](../../../../../../../tools/aut_cases.mjs) was new and uncommitted at run time; it is committed together with this record. No application file changed
- Dataset / role: none. No `.env` read; `DATABASE_URL`, `SUPABASE_URL` and `RESEND_API_KEY` unset in the shell. Database-backed tests mock the pool or use `example.invalid`
- Preconditions: both apps built from `07b9a1b` in this session ([SF-AUT-001](../../../../storefront/01_automated/SF-AUT-001_storefront-typecheck-build/run-001_2026-12-15/result.md), [ST-AUT-001](../../../../staff/01_automated/ST-AUT-001_staff-typecheck-build/run-001_2026-12-15/result.md))
- Command or manual procedure: `node tools/aut_cases.mjs --check` (80 files mapped once each), then `node tools/aut_cases.mjs`, which runs `node --conditions=react-server --test` on this case's files only:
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
- Previous run / bug / fix reference: none. The same tests passed as part of [SYS-AUT-001 run-002](../../../../staff/01_automated/SYS-AUT-001_repository-test-suite/run-002_2026-12-15/result.md)
- Outcome and reason: **PASS**. Exit 0

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Exit 0, every test in the 11 file(s) passes | Exit 0. 65 tests, 65 pass, 0 fail | This file |

## Cleanup and final data checks

No data written.

## Limits, service usage and follow-up

- Counts are node:test tests in these files. One case covers the group; individual tests are not separate cases.
- No Supabase, n8n, Vercel or paid service used.
