# SYS-INT-002 · run-001 · Order flow up to the deposit across both sites

- Cycle / application / test type / method: Cycle 3 / Storefront and Staff (shared) / Initial / 02_integration
- Requirement and case revision: [MFG-06](../../../../../../../docs/spec/specs/spec-MFG-06.md) BR-001 to BR-004, BR-013, BR-015 and owner decisions 2026-12-16; [MFG-07](../../../../../../../docs/spec/specs/spec-MFG-07.md) US-2; [MFG-09](../../../../../../../docs/spec/specs/spec-MFG-09.md) FR-003, FR-007, FR-008; [S33](../../../../../../../docs/spec/screens/S33-order-summary.md) #7; [S35](../../../../../../../docs/spec/screens/S35-customer-order-detail.md) #10 to #12; [PRD §6](../../../../../../../docs/prd.md) gates. Case revision 2026-12-17
- Started / finished / time zone / tester: 2026-12-17 15:25:37 (+07:00) to 2026-12-17 15:25:43 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `1e977f7`, no local application changes. Script [tests/integration/SYS-INT-002.mjs](../../../../../../../tests/integration/SYS-INT-002.mjs) at `1e977f7` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Demo Customer (`DEMO_CUSTOMER_EMAIL`), demo Sales Admin (`DEMO_STAFF_EMAIL`), UAT Sales (`SUPABASE_UAT_SALES_EMAIL`); product WL-POLO-002, 65/35 cotton-polyester
- Preconditions and fixture aliases: Both local apps running. Prices and limits read by [SYS-INT-002.expected.sql](../../../../../../../tests/integration/SYS-INT-002.expected.sql) at 2026-12-17T08:25:06.512504+00:00, saved as [expected.json](expected.json); expected totals are derived from them by the written rules. The design is new and has no design request, so no Sales case is linked
- Command or manual procedure: `node tests/integration/SYS-INT-002.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: none
- Outcome and reason: **FAIL**. First divergence at step 1

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Customer saves a new design without artwork → version 1, not linked to a design request | **Mismatch:** 422 INCOMPATIBLE_PRINT_METHOD, version undefined, request none | This file |
| 2 | The flow runs to the end | **Mismatch:** Stopped: No design, cannot continue | This file |

## Cleanup and final data checks

ORDER-A (Individual), ORDER-B (Business Buyer) and any order created by a failed check end Cancelled (terminal, kept). Their contracts are Voided. No payment attempt exists. The synthetic design and its versions stay in the demo Customer's gallery. Sessions signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.
- Writes to the shared class database, all synthetic: one design, quotes (expire after 30 minutes), the orders above with samples, contracts and PDFs in Storage, order events and in-app notifications. Cancelled orders count in the December S47 report.
- One read of each generated contract PDF from Storage through the app's signed link; the link is not recorded.
