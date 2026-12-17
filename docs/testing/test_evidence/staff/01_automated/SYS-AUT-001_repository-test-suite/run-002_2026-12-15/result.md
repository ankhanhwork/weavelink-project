# SYS-AUT-001 · run-002 · Repository automated test suite after fresh builds

- Cycle / application / test type / method: Cycle 1 local baseline / Storefront and Staff (shared) / Retest / 01_automated
- Requirement and case revision: test plan §4 step 3 (baseline), case revision 2026-12-15 (precondition: fresh production builds of both apps)
- Started / finished / time zone / tester: 2026-12-15 22:43 (+07:00), about 6 s. Tester QA (Quốc Anh), executed by an AI agent
- Environment: macOS 27.0.1, Apple M2 (8 cores), 16 GB RAM. Node v24.21.0, npm 11.19.0, TypeScript 5.9.3, Next.js 16.4.6. Locked dependencies already installed with `npm ci` on 07b9a1b; no reinstall for this run
- Branch / app SHA / working tree: `dev-qa-test-automation` at `07b9a1b900b01a030294eea348cfba355751f059` (latest `dev`), clean working tree
- Dataset / role: none. No `.env` is read by the commands below, and `DATABASE_URL`, `SUPABASE_URL` and `RESEND_API_KEY` were not set in the shell, so no shared database or provider was reachable
- Preconditions: both apps built from the target SHA in this session ([SF-AUT-001 run-001](../../../../storefront/01_automated/SF-AUT-001_storefront-typecheck-build/run-001_2026-12-15/result.md), [ST-AUT-001 run-001](../../ST-AUT-001_staff-typecheck-build/run-001_2026-12-15/result.md))
- Command or manual procedure: `npm test` from the repository root (`node --conditions=react-server --test tests/*.test.mjs`, 80 files)
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-15/result.md) failed on a stale build artifact; correction = rebuild before testing. No code change
- Outcome and reason: **PASS**. Exit 0

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Exit 0, every test passes | Exit 0. 409 tests, 409 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo. Duration about 6.4 s. The run-001 scaffold assertion (`/admin/orders` → 307 `/staff/login`) now passes | This file |

## Cleanup and final data checks

No data written. Database-backed tests mock the connection pool or use `example.invalid` hosts; the scaffold test empties `DATABASE_URL`.

## Limits, service usage and follow-up

- One case ID covers the whole suite for this baseline. Mapping the 80 files to per-requirement AUT cases is the next step (test plan §2 row C); counts here are tests, not cases.
- No Supabase, n8n, Vercel or paid service used.
