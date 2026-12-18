# SYS-INT-003 · run-002 · Order from quote to Completed, then in the S47 report

- Cycle / application / test type / method: Cycle 3 / Storefront and Staff (shared) / Retest / 02_integration
- Requirement and case revision: [PRD §6](../../../../../../../docs/prd.md); [MFG-06](../../../../../../../docs/spec/specs/spec-MFG-06.md) BR-006, BR-007, BR-013, BR-015 and owner decisions 2026-12-16; [MFG-07](../../../../../../../docs/spec/specs/spec-MFG-07.md) US-2 criterion 4; [MFG-11](../../../../../../../docs/spec/specs/spec-MFG-11.md) BR-001, BR-002. Case revision 2026-12-18
- Started / finished / time zone / tester: 2026-12-18 02:22:03 (+07:00) to 2026-12-18 02:22:24 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `d1f27fe` with local application changes. Script [tests/integration/SYS-INT-003.mjs](../../../../../../../tests/integration/SYS-INT-003.mjs) at `d1f27fe` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: UAT Customer (`customer@dony.com`), demo Sales Admin, SALES-B (`demo.user02`); 49 × WL-POLO-002, 65/35 cotton-polyester, with a requested sample
- Preconditions and fixture aliases: Migration `20261217191055_order_sample_fee_total` applied. Prices read by [SYS-INT-003.expected.sql](../../../../../../../tests/integration/SYS-INT-003.expected.sql) at 2026-12-17T19:16:40.103417+00:00, saved as [expected.json](expected.json)
- Command or manual procedure: `node tests/integration/SYS-INT-003.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-18/result.md), where step 4 counted the deposit and balance rows below the contract total, a script error
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | On the order, payment, Staff order and Staff contract pages the money lines show the sample fee and add up to the total | order: Merchandise total 6.370.000 VND; Design fee 0 VND; Sample fee 130.000 VND; Order total 6.530.000 VND. payment: Subtotal 6.370.000 VND; Design service fee 0 VND; Sample fee 130.000 VND; Order total 6.530.000 VND. Staff order: Subtotal (merchandise, 49 pcs) 6.370.000 ₫; Design fee 0 ₫; Sample fee 130.000 ₫; Total 6.530.000 ₫. contract: Design fee 0; Sample fee 130.000; Total 6.530.000 | [01_customer-order.png](01_customer-order.png), [02_payment-page.png](02_payment-page.png), [03_staff-order.png](03_staff-order.png), [04_staff-contract.png](04_staff-contract.png) |

## Cleanup and final data checks

Read-only: the money lines of the finished ORDER-F. Sessions signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.
- Only the money-line step of run-001 is repeated, so that no second completed order enters the revenue report.
