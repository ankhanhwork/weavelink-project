# SYS-INT-003 · run-003 · Order from quote to Completed, then in the S47 report

- Cycle / application / test type / method: Cycle 3 / Storefront and Staff (shared) / Regression / 02_integration
- Requirement and case revision: [PRD §6](../../../../../../../docs/prd.md); [MFG-06](../../../../../../../docs/spec/specs/spec-MFG-06.md) BR-006, BR-007, BR-013, BR-015 and owner decisions 2026-12-16; [MFG-07](../../../../../../../docs/spec/specs/spec-MFG-07.md) US-2 criterion 4; [MFG-11](../../../../../../../docs/spec/specs/spec-MFG-11.md) BR-001, BR-002. Case revision 2026-12-18
- Started / finished / time zone / tester: 2026-12-18 10:31:22 (+07:00) to 2026-12-18 10:33:21 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `b68bc51`, no local application changes. Script [tests/integration/SYS-INT-003.mjs](../../../../../../../tests/integration/SYS-INT-003.mjs) at `b68bc51` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: UAT Customer (`customer@dony.com`), demo Sales Admin, SALES-B (`demo.user02`); 49 × WL-POLO-002, 65/35 cotton-polyester, with a requested sample
- Preconditions and fixture aliases: Migration `20261217191055_order_sample_fee_total` applied. Prices read by [SYS-INT-003.expected.sql](../../../../../../../tests/integration/SYS-INT-003.expected.sql) at 2026-12-18T03:25:58.446887+00:00, saved as [expected.json](expected.json)
- Command or manual procedure: `node tests/integration/SYS-INT-003.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-18/result.md) and [run-002](../run-002_2026-12-18/result.md), which together passed every step
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | ORDER-F: 49 garments with a requested sample → created; the total includes one garment as sample fee (BUG-19) | 201 SO-2026-0101, total 6,530,000 (expected 6,530,000), fee 130,000 | This file |
| 2 | Revision on screen: the page first offers only Revise design; after the replacement quote is accepted it offers approval, and approving moves the order on (BUG-18) | Before: approve button 0. Accepting 200, total 6,530,000. After: approve button 1, revise link 0; then DigitalDesignApproved | [01_revision-accepted.png](01_revision-accepted.png) |
| 3 | The signed contract carries the same total; 50% deposit plus balance equals it | contract 6,530,000, deposit 3,265,000 + balance 3,265,000 | This file |
| 4 | On the order, payment, Staff order and Staff contract pages the money lines show the sample fee and add up to the total | order: Merchandise total 6.370.000 VND; Design fee 0 VND; Sample fee 130.000 VND; Order total 6.530.000 VND. payment: Subtotal 6.370.000 VND; Design service fee 0 VND; Sample fee 130.000 VND; Order total 6.530.000 VND. Staff order: Subtotal (merchandise, 49 pcs) 6.370.000 ₫; Design fee 0 ₫; Sample fee 130.000 ₫; Total 6.530.000 ₫. contract: Design fee 0; Sample fee 130.000; Total 6.530.000 | [02_customer-order.png](02_customer-order.png), [03_payment-page.png](03_payment-page.png), [04_staff-order.png](04_staff-order.png), [05_staff-contract.png](05_staff-contract.png) |
| 5 | Production before the deposit → 409. The deposit settles once: the same request replays, a new one and a second deposit → 409; the balance is not open yet (409) | 409 ORDER_ACTION_NOT_ALLOWED; deposit 3,265,000 200 → Confirmed; replay 200; again 409 PAYMENT_ALREADY_SETTLED; second deposit 409 PAYMENT_NOT_AVAILABLE; balance 409 PAYMENT_NOT_AVAILABLE; payments 1 | This file |
| 6 | A Sales cannot start production (403); Sales Admin can. From InProduction neither the Customer nor Sales Admin can cancel (409) and no refund appears (BR-013) | 403 FORBIDDEN; InProduction; Customer 409 CANCEL_NOT_ALLOWED, Sales Admin 409 CANCEL_NOT_ALLOWED; order InProduction, refunds 0 | This file |
| 7 | Shipping needs a tracking number and a delivery range from today on; then Shipped | no tracking 409 ORDER_ACTION_NOT_ALLOWED; past range 422 INVALID_DELIVERY_RANGE; Shipped | This file |
| 8 | Receipt needs recorded delivery proof (409 before it); proof is recorded once; the Customer confirms once → DeliveredAwaitingBalance, balance due in 7 days | before proof: Customer 409 RECEIPT_NOT_AVAILABLE, Staff 409 ORDER_ACTION_NOT_ALLOWED; proof 200, again 409 EVIDENCE_ALREADY_RECORDED; DeliveredAwaitingBalance, again 409 RECEIPT_NOT_AVAILABLE; due in 7 days | This file |
| 9 | A failed balance payment changes nothing; the retry completes the order; paying again or cancelling → 409 | 3,265,000 200 → DeliveredAwaitingBalance; retry Completed; again 409 PAYMENT_ALREADY_SETTLED; another payment 409 PAYMENT_NOT_AVAILABLE; cancel 409 CANCEL_NOT_ALLOWED | This file |
| 10 | Final state on both sites: Completed, deposit plus balance equals the contract total, no refund, contract Signed, history kept | Customer Completed, Staff Completed; captured 6,530,000 = contract 6,530,000; payments DEPOSIT Succeeded, BALANCE Failed, BALANCE Succeeded; refunds 0; contract Signed; 20 events | [06_completed.png](06_completed.png) |
| 11 | S47 for today, before against after: one more order, revenue and cash up by exactly the order total | orders 21 → 22 (as expected); cancellations 20 → 20 (as expected); revenue_vnd 6,530,000 → 13,060,000 (as expected); cash_vnd 6,530,000 → 13,060,000 (as expected); design_fee_revenue_vnd 0 → 0 (as expected) | This file |
| 12 | The S47 completed-orders table lists ORDER-F with its contract total | SO-2026-0101: listed true, Completed, 49 garments, 6,530,000 | This file |

## Cleanup and final data checks

ORDER-F ends Completed and stays, as approved: it counts in December revenue and cash. If the run stops earlier, the order is cancelled when the rules still allow it. Sessions signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.
- Writes to the shared class database, all synthetic: one design with two versions, one order with two samples, a contract with its PDF, two payments, events and notices, and two S47 snapshots (7 days). Payments are simulated; no bank is contacted.
- The S47 comparison is before against after, so another order completed in the same minutes would change it.
- Automatic receipt after three days and an overdue balance are not covered; they need time to pass.
