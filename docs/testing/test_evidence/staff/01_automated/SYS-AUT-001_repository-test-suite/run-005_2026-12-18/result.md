# SYS-AUT-001 · run-005 · Repository automated test suite

- Cycle / application / test type / method: Cycle 3 final regression (C3-13) / Storefront and Staff (shared) / Regression / 01_automated
- Requirement and case revision: test plan §4 step 3 (baseline). Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-18 10:24:05 to 10:24:37 (+07:00), all automated cases in one sequence. Tester QA (Quốc Anh), executed by an AI agent
- Environment: macOS 27.0.1, Apple M2 (8 cores), 16 GB RAM. Node v24.21.0, npm 11.19.0, TypeScript 5.9.3, Next.js 16.4.6. Installed dependencies reused: `package-lock.json` is unchanged since `7294951`, so `npm ci` was not repeated
- Branch / app SHA / working tree: `dev-qa-cycle3-final` at `b68bc51` (latest `dev`, after PR 125). Clean working tree apart from QA documents
- Dataset / role: none. `DATABASE_URL`, `SUPABASE_URL` and `RESEND_API_KEY` unset in the shell; database tests mock the pool or use `example.invalid`, so the shared database is not used
- Preconditions: both apps built from `b68bc51` in this sequence
- Command or manual procedure: `npm test` (`node --conditions=react-server --test tests/*.test.mjs`, 85 files)
- Previous run / bug / fix reference: [run-004](../run-004_2026-12-17/result.md) PASS at `1e977f7`. Change under test: PRs 113 to 125, including the fixes of BUG-17 to BUG-24
- Outcome and reason: **PASS**. Exit 0

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Exit 0, every test passes | Exit 0. 457 tests, 457 pass, 0 fail | This file |

## Cleanup and final data checks

No data written. Build output stays in the git-ignored `.next` folders.

## Limits, service usage and follow-up

- 457 tests, 11 more than at `1e977f7` (446), added by the fixes merged since. The 17 requirement cases add up to the same total.
- Raw logs are not committed (they contain local paths). No Supabase, n8n, Vercel or paid service used.
