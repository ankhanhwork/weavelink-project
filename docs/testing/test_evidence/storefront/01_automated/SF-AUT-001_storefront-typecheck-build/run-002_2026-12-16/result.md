# SF-AUT-001 · run-002 · Storefront typecheck and production build

- Cycle / application / test type / method: Cycle 2 local regression / Storefront / Regression / 01_automated
- Requirement and case revision: test plan §4 step 3 (baseline). Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-16 22:48:08 to 22:48:38 (+07:00), all automated cases in one sequence. Tester QA (Quốc Anh), executed by an AI agent
- Environment: macOS 27.0.1, Apple M2 (8 cores), 16 GB RAM. Node v24.21.0, npm 11.19.0, TypeScript 5.9.3, Next.js 16.4.6. Dependencies reinstalled with `npm ci` for this run
- Branch / app SHA / working tree: `dev-qa-aut-rerun` at `7294951` (latest `dev`), clean working tree
- Dataset / role: none. `DATABASE_URL`, `SUPABASE_URL` and `RESEND_API_KEY` unset in the shell; database tests mock the pool or use `example.invalid`, so the shared-database migration drift does not affect this run
- Preconditions: none
- Command or manual procedure: `npm run typecheck -w @weavelink/storefront`, then `npm run build -w @weavelink/storefront`
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-15/result.md) PASS at `07b9a1b`
- Outcome and reason: **PASS**. Both commands exited 0

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Typecheck exits 0 | Exit 0, no diagnostics | This file |
| 2 | Production build completes, exit 0 | Exit 0, 35/35 static pages, no warnings | This file |

## Cleanup and final data checks

No data written. Build output stays in the git-ignored `.next` folders.

## Limits, service usage and follow-up

- None beyond the general note below.
- Raw logs are not committed (they contain local paths). No Supabase, n8n, Vercel or paid service used.
