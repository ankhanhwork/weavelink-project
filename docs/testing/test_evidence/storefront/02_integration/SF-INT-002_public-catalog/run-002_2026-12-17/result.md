# SF-INT-002 · run-002 · Public catalog: Published only, prices, filters and paging

- Cycle / application / test type / method: Cycle 3 / Storefront / Regression / 02_integration
- Requirement and case revision: [MFG-04](../../../../../../../docs/spec/specs/spec-MFG-04.md) Published-only results, allowlisted filters, BR-008 volume pricing; [S14](../../../../../../../docs/spec/screens/S14-product-catalog.md), [S15](../../../../../../../docs/spec/screens/S15-product-detail.md). Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-17 15:19:20 (+07:00) to 2026-12-17 15:19:25 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `1e977f7`, no local application changes. Script [tests/integration/SF-INT-002.mjs](../../../../../../../tests/integration/SF-INT-002.mjs) at `1e977f7` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Synthetic class catalog, Guest. 12 Published products; one Archived, Draft and Hidden sample
- Preconditions and fixture aliases: Expected values computed by [SF-INT-002.expected.sql](../../../../../../../tests/integration/SF-INT-002.expected.sql) at 2026-12-17T08:18:15.19685+00:00 (read-only), saved as [expected.json](expected.json). Database and `dev` migrations are compared in the QA tracker
- Command or manual procedure: `node tests/integration/SF-INT-002.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-16/result.md) FAIL 9/10 at `4e90c08` (BUG-17, not fixed yet)
- Outcome and reason: **FAIL**. First divergence at step 6

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | GET /api/catalog → 200 and exactly the Published products | 200, 12 of 12, total 12 | This file |
| 2 | Every card's From price equals the MOQ tier plus the cheapest fabric | 12/12 match | This file |
| 3 | Paging with page_size=5 covers every product once; a page past the end is empty with the same total | 12 rows, 12 unique; page 99: 0 rows, total 12 | This file |
| 4 | Filter category "Phụ kiện" returns exactly its Published products | 1 of 1 | This file |
| 5 | Filter size M returns exactly the products offering M | 10 of 10 | This file |
| 6 | Sorting by price ascending and descending orders the From prices and keeps every product | **Mismatch:** ascending false (12), descending false (12) | This file |
| 7 | Published product detail → 200 | 200 | This file |
| 8 | Archived, Draft and Hidden products are not listed and their detail → 404 | Archived 404 NOT_FOUND; Draft 404 NOT_FOUND; Hidden 404 NOT_FOUND | This file |
| 9 | Unknown and malformed product IDs → 404 | 404 NOT_FOUND; 404 NOT_FOUND | This file |
| 10 | Invalid requests are refused without broadening the query: unknown or repeated parameters and bad paging → 400; unknown values and reversed price range → 422 | page_size=101 → 400; page=0 → 400; sort=popular → 400; foo=1 → 400; size=M&size=L → 400; category=Unknown → 422; min_price=200000&max_price=100000 → 422; cat=does_not_exist → 422 | This file |

## Cleanup and final data checks

Read-only; nothing to clean up.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.

