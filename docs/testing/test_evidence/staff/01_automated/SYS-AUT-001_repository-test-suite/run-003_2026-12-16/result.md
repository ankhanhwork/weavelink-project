# SYS-AUT-001 · run-003 · Repository automated test suite

- Cycle / application / test type / method: Cycle 2 local regression / Storefront and Staff (shared) / Regression / 01_automated
- Requirement and case revision: test plan §4 step 3 (baseline). Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-16 22:48:08 to 22:48:38 (+07:00), all automated cases in one sequence. Tester QA (Quốc Anh), executed by an AI agent
- Environment: macOS 27.0.1, Apple M2 (8 cores), 16 GB RAM. Node v24.21.0, npm 11.19.0, TypeScript 5.9.3, Next.js 16.4.6. Dependencies reinstalled with `npm ci` for this run
- Branch / app SHA / working tree: `dev-qa-aut-rerun` at `7294951` (latest `dev`), clean working tree
- Dataset / role: none. `DATABASE_URL`, `SUPABASE_URL` and `RESEND_API_KEY` unset in the shell; database tests mock the pool or use `example.invalid`, so the shared-database migration drift does not affect this run
- Preconditions: both apps built from `7294951` in this sequence
- Command or manual procedure: `npm test` (`node --conditions=react-server --test tests/*.test.mjs`, 82 files)
- Previous run / bug / fix reference: [run-002](../run-002_2026-12-15/result.md) PASS 409/409 at `07b9a1b`
- Outcome and reason: **PASS**. Exit 0

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Exit 0, every test passes | Exit 0. 437 tests, 437 pass, 0 fail | This file |

## Cleanup and final data checks

No data written. Build output stays in the git-ignored `.next` folders.

## Limits, service usage and follow-up

- 28 more tests and 2 more files than Cycle 1 (Storefront AI and customer CRM work merged into `dev`).
- Raw logs are not committed (they contain local paths). No Supabase, n8n, Vercel or paid service used.
