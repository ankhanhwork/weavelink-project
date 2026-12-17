# ST-INT-001 · run-001 · S47 Overview totals match an independent oracle

- Cycle / application / test type / method: Cycle 1 / Staff / Initial / 02_integration
- Requirement and case revision: [MFG-11](../../../../../../../docs/spec/specs/spec-MFG-11.md) BR-001 revenue and cash, BR-002 orders, cancellations and new customers, BR-003 Sales Admin only; [S47](../../../../../../../docs/spec/screens/S47-analytics.md) Apply, product filter, 7-day result snapshot. Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-16 21:55:17 (+07:00) to 2026-12-16 21:55:27 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `ee669b0`, no local application changes. Script [tests/integration/ST-INT-001.mjs](../../../../../../../tests/integration/ST-INT-001.mjs) at `ee669b0` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Synthetic orders, payments and refunds already in the class database. Period 2026-11-01 to 2026-12-01 (exclusive), Asia/Ho_Chi_Minh; product filter P = `35f37346-e794-57d5-b077-84d35fa8d11f` (most orders in the period)
- Preconditions and fixture aliases: Expected values computed independently from the spec definitions by [ST-INT-001.expected.sql](../../../../../../../tests/integration/ST-INT-001.expected.sql) at 2026-12-16T14:54:38.619933+00:00 (read-only), saved as [expected.json](expected.json). The period is closed, so the facts should not change between the oracle and the API call
- Command or manual procedure: `node tests/integration/ST-INT-001.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: none
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Apply the period (all products) → 200 with the requested window, a result ID and financial data available | 200, window 2026-11-01 → 2026-12-01 (exclusive end), result 574d2efc, datasets revenue/orders/customers | This file |
| 2 | KPIs (all products) equal the independent oracle | orders 60, cancellations 30, new_customers 1, revenue_vnd 8170000, cash_vnd 47030000, design_fee_revenue_vnd 0 | This file |
| 3 | The saved result expires 7 days after it was generated | 168.00 hours | This file |
| 4 | Apply with product P → 200 and KPIs equal the oracle for P | 200, orders 33, cancellations 23, new_customers 1, revenue_vnd 4610000, cash_vnd 6390000, design_fee_revenue_vnd 0 | This file |
| 5 | Reopen the first result by its ID → the same snapshot, marked replayed, same as_of and KPIs | 200, replayed true, as_of same, KPIs identical | This file |
| 6 | A result ID combined with a filter → 422; an unknown result ID → 410 | 422 INVALID_RESULT; 410 RESULT_UNAVAILABLE | This file |
| 7 | Reversed range, range outside the last 12 months, start without end, and a product with no orders → 422 each | 422 INVALID_REPORTING_RANGE; 422 INVALID_REPORTING_RANGE; 422 INVALID_REPORTING_RANGE; 422 INVALID_PRODUCT | This file |
| 8 | A Sales (not Sales Admin) → 403, also when reopening the saved result; no session → 401 | 403 FORBIDDEN; reopen 403 FORBIDDEN; 401 AUTHENTICATION_REQUIRED | This file |

## Cleanup and final data checks

No business data is changed. Each successful Overview request stores one result snapshot in `analytics_results` (expires after 7 days); this run creates two. Sessions signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.

- Coverage limits of this period's data:
  - No completed order in November carried a design fee, so the fee component was only checked at 0.
  - No refund of a completed order fell in the period, so the "finance unavailable" branch was not reached.
  - There was a single new customer.
  - Buyer type and organization filters, the Journey & conversion tab, export and AI are outside this case.
