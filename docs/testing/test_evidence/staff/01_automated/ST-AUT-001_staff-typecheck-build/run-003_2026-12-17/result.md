# ST-AUT-001 · run-003 · Staff typecheck and production build

- Cycle / application / test type / method: Cycle 3 local regression / Staff / Regression / 01_automated
- Requirement and case revision: test plan §4 step 3 (baseline). Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-17 15:13:42 to 15:14:26 (+07:00), all automated cases in one sequence. Tester QA (Quốc Anh), executed by an AI agent
- Environment: macOS 27.0.1, Apple M2 (8 cores), 16 GB RAM. Node v24.21.0, npm 11.19.0, TypeScript 5.9.3, Next.js 16.4.6. Installed dependencies reused: `package-lock.json` is unchanged since `7294951`, so `npm ci` was not repeated
- Branch / app SHA / working tree: `dev-qa-cycle3` at `1e977f7` (latest `dev`). Application code clean; uncommitted changes only in `tools/aut_cases.mjs` (mapping of 3 new test files) and QA documents
- Dataset / role: none. `DATABASE_URL`, `SUPABASE_URL` and `RESEND_API_KEY` unset in the shell; database tests mock the pool or use `example.invalid`, so the shared-database migration drift does not affect this run
- Preconditions: none
- Command or manual procedure: `npm run typecheck -w @weavelink/staff`, `npm run build -w @weavelink/staff`, then workspace-wide `npm run typecheck`
- Previous run / bug / fix reference: [run-002](../run-002_2026-12-16/result.md) PASS at `7294951`. Change under test: everything merged into `dev` since then, including new order, price, sample, contract and design rules
- Outcome and reason: **PASS**. All three commands exited 0; one build warning recorded below

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Typecheck exits 0 | Exit 0, no diagnostics | This file |
| 2 | Production build completes, exit 0 | Exit 0, 49/49 static pages, **1 warning** | This file |
| 3 | All-workspace typecheck exits 0 | Exit 0 | This file |

## Cleanup and final data checks

No data written. Build output stays in the git-ignored `.next` folders.

## Limits, service usage and follow-up

- Staff build printed one Turbopack warning: `apps/staff/src/lib/product-images.ts:65` reads from `../storefront` with a dynamic pattern that traces about 21,600 files into the Staff build. It dates from `fb967d1` (2026-10-30) and was present on 2026-12-15 too. It does not fail this case's expectations; no defect opened.
- Raw logs are not committed (they contain local paths). No Supabase, n8n, Vercel or paid service used.
