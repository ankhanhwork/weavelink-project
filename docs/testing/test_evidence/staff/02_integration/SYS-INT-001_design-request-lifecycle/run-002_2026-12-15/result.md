# SYS-INT-001 · run-002 · Design request lifecycle across both sites

- Cycle / application / test type / method: Cycle 1 / Storefront and Staff (shared) / Retest / 02_integration
- Requirement and case revision: [MFG-05](../../../../../../../docs/spec/specs/spec-MFG-05.md) request states, idempotency and fee proposal; [S24](../../../../../../../docs/spec/screens/S24-design-service-request.md) submit; [S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) §3.11 review and assessment; [S26](../../../../../../../docs/spec/screens/S26-design-request-detail.md) customer view, fee acceptance and cancellation. Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-15 23:08:48 (+07:00) to 2026-12-15 23:09:03 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `fd0423b`, no local application changes. Script [tests/integration/SYS-INT-001.mjs](../../../../../../../tests/integration/SYS-INT-001.mjs) at `fd0423b` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Demo Customer (`DEMO_CUSTOMER_EMAIL`) and demo Sales Admin (`DEMO_STAFF_EMAIL`); the first Published catalog product; the Customer's open, classified lead (alias LEAD-C)
- Preconditions and fixture aliases: Both local apps running. The demo Customer has one open lead classified as Business Buyer or Reseller Shop
- Command or manual procedure: `node tests/integration/SYS-INT-001.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: Retest of [run-001](../run-001_2026-12-15/result.md) after correcting the step 12 expectation (test error)
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Customer submits a request with an Idempotency-Key → success, state Submitted | 200, request 80eb4705, state Submitted | This file |
| 2 | Same key and same body again → the same request, no duplicate | 200, request 80eb4705 | This file |
| 3 | Same key with a different body → 409 KEY_CONFLICT | 409 KEY_CONFLICT | This file |
| 4 | Staff: REQ-1 appears on the Customer's lead as Submitted and the awaiting count rises by one | state Submitted, awaiting 1 → 2 | This file |
| 5 | Assess while still Submitted → 409 REQUEST_CONFLICT | 409 REQUEST_CONFLICT | This file |
| 6 | Start review → UnderReview version 2; replaying the same key returns the same result | 200 UnderReview v2; replay 200 UnderReview v2 | This file |
| 7 | Assess Complex with a 150,000 VND fee → FeeProposed, proposal v1 | 200 FeeProposed v3, fee 150000, proposal v1 | This file |
| 8 | A second assessment with the old version → 409 VERSION_CONFLICT | 409 VERSION_CONFLICT | This file |
| 9 | Customer sees FeeProposed with the proposed fee and no CRM fields | 200, state FeeProposed, fee 150000, CRM fields exposed: none | This file |
| 10 | Customer accepts with a stale version → 409, nothing accepted | 409 REQUEST_CONFLICT | This file |
| 11 | Customer cancels while FeeProposed → Cancelled | 200, state Cancelled | This file |
| 12 | After cancellation, staff review is refused (409) | 409 REQUEST_CONFLICT | This file |
| 13 | A repeated cancel → 200 Cancelled as a no-op: version unchanged | 200 Cancelled v4; stored version 4 | This file |
| 14 | Final state: Cancelled on both sites and the awaiting count is back to its start | Staff Cancelled, Customer Cancelled, awaiting 1 → 1 | This file |

## Cleanup and final data checks

Creates one request (alias REQ-1, id prefix in step 1) with requirement text starting "SYS-INT-001". It ends Cancelled by the Customer (terminal, kept as history; requests are never deleted). Final checks: the lead's awaiting-assessment count is back to its starting value and REQ-1 shows Cancelled on both sites. Sessions signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.
- Writes to the shared class database: one DesignRequest row with its outbox events and notifications, all synthetic.
