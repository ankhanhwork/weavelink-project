# ST-INT-004 · run-001 · Staff order scope

- Cycle / application / test type / method: Cycle 2 / Staff / Initial / 02_integration
- Requirement and case revision: [S36](../../../../../../../docs/spec/screens/S36-staff-orders.md) acceptance 3 and the shared Sales / Sales Admin view; [S37](../../../../../../../docs/spec/screens/S37-staff-order-detail.md) Sales sees only assigned-customer orders, read-only; MFG-07 F-ORD-005. Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-16 22:59:05 (+07:00) to 2026-12-16 22:59:19 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `4e90c08`, no local application changes. Script [tests/integration/ST-INT-004.mjs](../../../../../../../tests/integration/ST-INT-004.mjs) at `4e90c08` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Demo Sales Admin and UAT Sales; 65 synthetic orders, of which 0 belong to customers assigned to the UAT Sales; a sample order outside their scope (alias ORDER-F)
- Preconditions and fixture aliases: Expected totals computed by [ST-INT-004.expected.sql](../../../../../../../tests/integration/ST-INT-004.expected.sql) at 2026-12-16T15:58:38.800967+00:00 (read-only), saved as [expected.json](expected.json). The shared database has migrations that are not in `dev` (see the QA tracker)
- Command or manual procedure: `node tests/integration/ST-INT-004.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: none
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Sales Admin list → 200 with every order and operate rights | 200, total 65 (expected 65), can_operate true | This file |
| 2 | Status filter Cancelled matches the oracle | total 30 (expected 30) | This file |
| 3 | Exact order number search returns that one order | total 1, match true | This file |
| 4 | Sales list → 200 with only assigned-customer orders, no operate rights | 200, total 0 (expected 0), 0 rows, 0 product options, can_operate false | This file |
| 5 | Sales searching ORDER-F by number finds nothing | total 0 | This file |
| 6 | Sales opening ORDER-F → 404 (existence not disclosed); Sales Admin → 200 | Sales 404 NOT_FOUND; Admin 200 | This file |
| 7 | Sales attempting an order action → 403, order unchanged | 403 FORBIDDEN; version 3 → 3, status PendingContract | This file |
| 8 | Sales downloading a contract PDF → 403 | 403 FORBIDDEN | This file |
| 9 | No session → 401 for list and detail | 401 AUTHENTICATION_REQUIRED; 401 AUTHENTICATION_REQUIRED | This file |
| 10 | Unsupported status, page size, reversed dates and unknown filter → 422 each | 422 INVALID_FILTER; 422 INVALID_FILTER; 422 INVALID_FILTER; 422 INVALID_FILTER | This file |

## Cleanup and final data checks

Read-only; no write is accepted. ORDER-F's version is checked unchanged. Sessions signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.
- The UAT Sales has no assigned customer, so "a Sales sees their own orders" is not exercised here.

- Observation outside this case's checks: [S36](../../../../../../../docs/spec/screens/S36-staff-orders.md) §1 says the Sales Admin may filter by assigned Sales employee, but the list API has no such filter (`status, q, from, to, product, customer, page, page_size`). Raised with the lead; no defect opened yet.
