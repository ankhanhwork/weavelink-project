# SYS-AUT-001 · run-001 · Repository automated test suite

- Cycle / application / test type / method: Cycle 1 local baseline / Storefront and Staff (shared) / Initial / 01_automated
- Requirement and case revision: test plan §4 step 3 (baseline), case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-15 22:41 (+07:00), about 7 s. Tester QA (Quốc Anh), executed by an AI agent
- Environment: macOS 27.0.1, Apple M2 (8 cores), 16 GB RAM. Node v24.21.0, npm 11.19.0, TypeScript 5.9.3, Next.js 16.4.6. Locked dependencies already installed with `npm ci` on 07b9a1b; no reinstall for this run
- Branch / app SHA / working tree: `dev-qa-test-automation` at `07b9a1b900b01a030294eea348cfba355751f059` (latest `dev`), clean working tree
- Dataset / role: none. No `.env` is read by the commands below, and `DATABASE_URL`, `SUPABASE_URL` and `RESEND_API_KEY` were not set in the shell, so no shared database or provider was reachable
- Preconditions: none recorded at the time. The production builds in `apps/*/.next` were the ones left on the machine from an earlier build at `a4e1845`, before `dev` was pulled
- Command or manual procedure: `npm test` from the repository root (`node --conditions=react-server --test tests/*.test.mjs`, 80 files). Run order this session: typecheck, then **test**, then build
- Previous run / bug / fix reference: none
- Outcome and reason: **FAIL**. Exit 1: 409 tests, 408 pass, 1 fail. Classified as a **test fixture error**, not a product defect (see below). Kept as observed

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Exit 0, every test passes | Exit 1. `tests/scaffold.test.mjs` "staff: production page, isolated shell and unreleased route" failed: `GET /admin/orders` returned 200, expected 307 redirect to `/staff/login` (assertion at line 58). The other 408 tests passed | This file |

## Investigation

- `tests/scaffold.test.mjs` does not build the apps: it starts `next start` on whatever production build is already in `apps/*/.next`.
- That build was older than the target. `dev` added the Staff Orders redirect and this assertion after it (`457b2be test: verify legacy staff orders redirect`, plus `aa61f14`, `6dc5a9e`).
- The same suite passed on the same SHA once both apps were rebuilt: [run-002](../run-002_2026-12-15/result.md).
- Classification: test fixture error (stale build artifact). No defect opened. Correction: run `npm run build` before `npm test`; recorded in the case preconditions.

## Cleanup and final data checks

No data written. The scaffold test starts local servers on 127.0.0.1 with `DATABASE_URL` emptied and stops them at the end.

## Limits, service usage and follow-up

- Raw logs are not committed (they contain local absolute paths); the failing assertion is quoted above.
- No Supabase, n8n, Vercel or paid service used.
