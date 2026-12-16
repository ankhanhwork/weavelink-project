# SF-INT-002 · run-001 · Public catalog: Published only, prices, filters and paging

- Cycle / application / test type / method: Cycle 2 / Storefront / Initial / 02_integration
- Requirement and case revision: [MFG-04](../../../../../../../docs/spec/specs/spec-MFG-04.md) Published-only results, allowlisted filters, BR-008 volume pricing; [S14](../../../../../../../docs/spec/screens/S14-product-catalog.md), [S15](../../../../../../../docs/spec/screens/S15-product-detail.md). Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-16 22:58:30 (+07:00) to 2026-12-16 22:58:36 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `4e90c08`, no local application changes. Script [tests/integration/SF-INT-002.mjs](../../../../../../../tests/integration/SF-INT-002.mjs) at `4e90c08` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Synthetic class catalog, Guest. 12 Published products; one Archived, Draft and Hidden sample
- Preconditions and fixture aliases: Expected values computed by [SF-INT-002.expected.sql](../../../../../../../tests/integration/SF-INT-002.expected.sql) at 2026-12-16T15:57:36.767218+00:00 (read-only), saved as [expected.json](expected.json). The shared database has migrations that are not in `dev` (see the QA tracker), including price tiers, so this run describes `dev` code against that data
- Command or manual procedure: `node tests/integration/SF-INT-002.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: none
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


## Investigation (2026-12-16, same session)

- Step 6 is a product defect, logged as [BUG-17](../../../bug_report.md). `apps/storefront/src/lib/catalog-query.ts:58` reads `byPrice(a,b)??input.sort==="created_at"?…:…`, which JavaScript parses as `(byPrice(a,b)??input.sort==="created_at") ? … : …`. A non-zero price difference is truthy, so products are ordered by creation date; equal prices fall to the name. Introduced with price sorting in `6ee3c60` (2026-11-23).
- Scope: `GET /api/catalog?sort=unit_price_vnd|price_desc` without `view=styles`. The catalog page requests `view=styles`, which sorts the style cards again and is ordered correctly (checked: ascending 49000 → 283000). The Finder removes `sort`.
- The expected result is unchanged. The run stays FAIL until a fix is retested.
