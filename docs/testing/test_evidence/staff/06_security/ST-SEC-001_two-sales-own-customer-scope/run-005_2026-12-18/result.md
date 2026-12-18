# ST-SEC-001 · run-005 · Two Sales users, each limited to their own customer

- Cycle / application / test type / method: Cycle 3 / Staff / Retest / 06_security
- Requirement and case revision: [S28](../../../../../../../docs/spec/screens/S28-sales-pipeline.md) §3.1 to §3.3; [S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) TR-08; [S36](../../../../../../../docs/spec/screens/S36-staff-orders.md) and [S37](../../../../../../../docs/spec/screens/S37-staff-order-detail.md) assigned-customer orders, read-only; [MFG-07](../../../../../../../docs/spec/specs/spec-MFG-07.md) F-ORD-005. Case revision 2026-12-18
- Started / finished / time zone / tester: 2026-12-18 02:35:57 (+07:00) to 2026-12-18 02:37:14 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `335d9c0` with local application changes. Script [tests/integration/ST-SEC-001.mjs](../../../../../../../tests/integration/ST-SEC-001.mjs) at `335d9c0` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: SALES-A = UAT Sales (`SUPABASE_UAT_SALES_EMAIL`) with CUSTOMER-A = demo Customer; SALES-B = synthetic `demo.user02` with CUSTOMER-B = UAT Customer (`customer@dony.com`); demo Sales Admin
- Preconditions and fixture aliases: Both local apps running. Order counts and the first owner of LEAD-A read by [ST-SEC-001.expected.sql](../../../../../../../tests/integration/ST-SEC-001.expected.sql) at 2026-12-17T19:35:45.625503+00:00, saved as [expected.json](expected.json)
- Command or manual procedure: `node tests/integration/ST-SEC-001.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: [run-004](../run-004_2026-12-18/result.md), whose step 12 expected a case of a lead that never had an owner, an error in the reference query
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | CUSTOMER-B sends a design request → a lead opens in Lead In; neither Sales can open it yet (404 each) | 200; LEAD-B LEAD_IN, BusinessBuyer; 404 NOT_FOUND; 404 NOT_FOUND | This file |
| 2 | A Sales cannot write to a Lead In lead that has no owner yet → 404 each, nothing stored (S28 §3.1) | interaction 404 NOT_FOUND; note 404 NOT_FOUND; stage 404 NOT_FOUND; interaction stored on the lead: false | This file |
| 3 | Sales Admin assigns LEAD-B to SALES-B and reassigns LEAD-A to SALES-A; LEAD-A keeps its stage | LEAD-B 200 ASSIGNED; LEAD-A 200 ASSIGNED → ASSIGNED | This file |
| 4 | Fixture: each customer has an order; CUSTOMER-B's is new | ORDER-A SO-2026-0095; ORDER-B SO-2026-0096, AwaitingDigitalApproval | This file |
| 5 | SALES-A: the pipeline shows the own open lead only, and exactly the own customer's cases | 1 open lead(s), own: true; 112 cases (expected 112), other order listed: false; can_assign false | This file |
| 6 | SALES-A: the order list holds exactly the own customer's orders, read-only; searching the other customer's order number finds nothing | total 83 (expected 83), can_operate false, includes own true; search 0 | This file |
| 7 | SALES-A: own lead, order and design records open (200) | lead 200; lead (Sales view) 200; lead orders 200; order 200; order in pipeline 200; order case 200; design context 200 | This file |
| 8 | SALES-A: the same addresses for the other customer → 404, existence not disclosed | lead 404; lead (Sales view) 404; lead orders 404; order 404; order in pipeline 404; order case 404; design context 404; design 404 | This file |
| 9 | SALES-A: writing to the other lead → 404 each, lead unchanged | move stage 404; edit 404; note 404; interaction 404; review 404; technical flag 404; version 3 → 3, stage ASSIGNED → ASSIGNED | This file |
| 10 | SALES-A: Sales Admin work is refused (403), also on the own customer | take the other lead 403 FORBIDDEN; give away the own lead 403 FORBIDDEN; Lead In stage 403 FORBIDDEN; filter by owner 403 FORBIDDEN; cancel the own order 403 FORBIDDEN; payments 403 FORBIDDEN; design request queue 403 FORBIDDEN | This file |
| 11 | SALES-A: notices do not name the other customer or order | 15 notices, 15 can be opened | This file |
| 12 | SALES-B: the pipeline shows the own open lead only, and exactly the own customer's cases | 1 open lead(s), own: true; 15 cases (expected 15), other order listed: false; can_assign false | This file |
| 13 | SALES-B: the order list holds exactly the own customer's orders, read-only; searching the other customer's order number finds nothing | total 10 (expected 10), can_operate false, includes own true; search 0 | This file |
| 14 | SALES-B: own lead, order and design records open (200) | lead 200; lead (Sales view) 200; lead orders 200; order 200; order in pipeline 200; order case 200; design context 200 | This file |
| 15 | SALES-B: the same addresses for the other customer → 404, existence not disclosed | lead 404; lead (Sales view) 404; lead orders 404; order 404; order in pipeline 404; order case 404; design context 404; design 404 | This file |
| 16 | SALES-B: writing to the other lead → 404 each, lead unchanged | move stage 404; edit 404; note 404; interaction 404; review 404; technical flag 404; version 27 → 27, stage ASSIGNED → ASSIGNED | This file |
| 17 | SALES-B: Sales Admin work is refused (403), also on the own customer | take the other lead 403 FORBIDDEN; give away the own lead 403 FORBIDDEN; Lead In stage 403 FORBIDDEN; filter by owner 403 FORBIDDEN; cancel the own order 403 FORBIDDEN; payments 403 FORBIDDEN; design request queue 403 FORBIDDEN | This file |
| 18 | SALES-B: notices do not name the other customer or order | 9 notices, 5 can be opened | This file |
| 19 | SALES-A in the browser: pipeline and customer list show the own customer; the other one is absent, or at most a closed past assignment without email or link | Pipeline: 44 cards, other customer's name or order: absent. Customers: own link, other absent. Other profile page: 404, name shown false | [pipeline](sales-a_pipeline.png), [customers](sales-a_customers.png) |
| 20 | SALES-B in the browser: pipeline and customer list show the own customer; the other one is absent, or at most a closed past assignment without email or link | Pipeline: 15 cards, other customer's name or order: absent. Customers: own link, other "Previously assigned" true, links 0, email shown false. Other profile page: 404, name shown false | [pipeline](sales-b_pipeline.png), [customers](sales-b_customers.png) |
| 21 | LEAD-A goes back to its first owner → SALES-A loses lead, orders and design access at once; SALES-B keeps theirs | 200, stage ASSIGNED, first owner checked by SQL; SALES-A 404 NOT_FOUND; 404 NOT_FOUND; 404 NOT_FOUND, 0 leads, 0 orders; SALES-B ORDER-B 200 | This file |
| 22 | Cleanup: ORDER-B and REQUEST-B end Cancelled | ORDER-B Cancelled; REQUEST-B Cancelled | This file |

## Cleanup and final data checks

LEAD-A returns to its first owner at the same stage (version +2, two assignment records and their notices). REQUEST-B and ORDER-B end Cancelled (kept). LEAD-B stays open with SALES-B for SYS-E2E-001. Sessions signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.
- Writes to the shared class database, all synthetic: two reassignments of LEAD-A, one design request with the lead it opens, its assignment, one order, and the related events and notices.
- Covers the Sales role with one customer each. Team members who hold several roles were not signed in.
