# SYS-INT-002 · run-003 · Order flow up to the deposit across both sites

- Cycle / application / test type / method: Cycle 3 / Storefront and Staff (shared) / Retest / 02_integration
- Requirement and case revision: [MFG-06](../../../../../../../docs/spec/specs/spec-MFG-06.md) BR-001 to BR-004, BR-013, BR-015 and owner decisions 2026-12-16; [MFG-07](../../../../../../../docs/spec/specs/spec-MFG-07.md) US-2; [MFG-09](../../../../../../../docs/spec/specs/spec-MFG-09.md) FR-003, FR-007, FR-008; [S33](../../../../../../../docs/spec/screens/S33-order-summary.md) #7; [S35](../../../../../../../docs/spec/screens/S35-customer-order-detail.md) #10 to #12; [PRD §6](../../../../../../../docs/prd.md) gates. Case revision 2026-12-17
- Started / finished / time zone / tester: 2026-12-17 15:28:28 (+07:00) to 2026-12-17 15:30:15 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `1e977f7`, no local application changes. Script [tests/integration/SYS-INT-002.mjs](../../../../../../../tests/integration/SYS-INT-002.mjs) at `1e977f7` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Demo Customer (`DEMO_CUSTOMER_EMAIL`), demo Sales Admin (`DEMO_STAFF_EMAIL`), UAT Sales (`SUPABASE_UAT_SALES_EMAIL`); product WL-POLO-002, 65/35 cotton-polyester
- Preconditions and fixture aliases: Both local apps running. Prices and limits read by [SYS-INT-002.expected.sql](../../../../../../../tests/integration/SYS-INT-002.expected.sql) at 2026-12-17T08:25:06.512504+00:00, saved as [expected.json](expected.json); expected totals are derived from them by the written rules. The design is new and has no design request, so no Sales case is linked
- Command or manual procedure: `node tests/integration/SYS-INT-002.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: [run-002](../run-002_2026-12-17/result.md) FAIL 26/32. This run adds ORDER-C and records the response when a revision quote is accepted; later totals no longer assume that a failed revision succeeded
- Outcome and reason: **FAIL**. First divergence at step 11

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Customer saves a new design without artwork → version 1, not linked to a design request | 200, version 1, request none | This file |
| 2 | The order form offers this design with the stored limits and tiers | minimum 10, maximum 499, 4 tiers | This file |
| 3 | 9 garments → 422 MOQ_NOT_MET; 500 → 422 CAPACITY_EXCEEDED | 422 MOQ_NOT_MET; 422 CAPACITY_EXCEEDED | This file |
| 4 | Business Buyer without a tax ID, and the retired Reseller Shop → 422 naming the field | 422 INVALID_INPUT [buyer_tax_id]; 422 INVALID_INPUT [buyer_type] | This file |
| 5 | Quotes follow the tiers and the sample rule: optional below 50 for a fee of 130,000, required and free from 50 | 49, no sample: Skipped fee 0, total 6,400,000 (expected 6,400,000); 49, sample requested: Requested fee 130,000, total 6,530,000 (expected 6,530,000); 499: Required fee 0, total 56,417,000 (expected 56,417,000); 50: Required fee 0, total 6,230,000 (expected 6,230,000) | This file |
| 6 | Same quote key and body → the same quote; same key with another quantity → 409 KEY_CONFLICT | same quote; 409 KEY_CONFLICT | This file |
| 7 | ORDER-A: Individual without a tax ID, 10 garments, no sample → created as AwaitingDigitalApproval | 201 SO-2026-0071 AwaitingDigitalApproval, total 1,330,000 (expected 1,330,000) | This file |
| 8 | ORDER-A: digital approval skips the sample and goes straight to PendingContract; staff cannot start a sample (409) | PendingContract; 409 ORDER_ACTION_NOT_ALLOWED | This file |
| 9 | ORDER-A: Sales Admin generates the contract for individuals; it binds no sample and equals the order total | 200, template "Điều khoản đặt may cho khách cá nhân", contract total 1,330,000 | This file |
| 10 | ORDER-A: Sales Admin cancels with a reason → Cancelled, contract Voided, nothing to refund | 200 Cancelled, contract Voided, refunds 0 | This file |
| 11 | ORDER-C: 49 garments with a requested sample → created, the sample fee is part of the total | **Mismatch:** 503 ORDER_UNAVAILABLE no order, total 0 (expected 6,530,000) | This file |
| 12 | Choosing standard production issues a replacement quote with the same total | 201, total 6,230,000 | This file |
| 13 | Submitting the superseded quote → refused, no order created (S33 #7) | **Mismatch:** 201, created SO-2026-0072 from the superseded quote | This file |
| 14 | ORDER-B: Business Buyer, 50 garments → created once: a retry returns the same order and the used quote → 409 QUOTE_UNAVAILABLE | 201 SO-2026-0073, total 6,230,000; retry same order; 409 QUOTE_UNAVAILABLE | This file |
| 15 | Before digital approval no later gate opens: sample, contract, production, sample approval, deposit and balance → 409 each, version unchanged | start sample 409 ORDER_ACTION_NOT_ALLOWED; generate contract 409 ORDER_ACTION_NOT_ALLOWED; start production 409 ORDER_ACTION_NOT_ALLOWED; approve sample 409 ORDER_STATE_CONFLICT; pay deposit 409 PAYMENT_NOT_AVAILABLE; pay balance 409 PAYMENT_NOT_AVAILABLE; version 1 | This file |
| 16 | A Sales (not Sales Admin) cannot operate the order → 403 | 403 FORBIDDEN | This file |
| 17 | Sample cycle 1: approval → sample started → dispatched | DigitalDesignApproved → SampleInPreparation → SampleShipped | This file |
| 18 | Contract before sample approval → 409; a stale order version → 409 VERSION_CONFLICT | 409 ORDER_ACTION_NOT_ALLOWED; 409 VERSION_CONFLICT | This file |
| 19 | Sample revision needs a reason of at least 10 characters (422); a valid one returns the order to AwaitingDigitalApproval, cycle 2 | 422 REVISION_REASON_REQUIRED; AwaitingDigitalApproval, next cycle 2 | This file |
| 20 | A replacement quote for the unchanged design → 409 REVISED_DESIGN_REQUIRED; with another quantity → 409 REVISION_SNAPSHOT_MISMATCH | 409 REVISED_DESIGN_REQUIRED; 409 REVISION_SNAPSHOT_MISMATCH | This file |
| 21 | First revision is free and keeps the order number | **Mismatch:** quote 201 fee 0, total 6,230,000 (expected 6,230,000); accepting it 503 ORDER_UNAVAILABLE; order AwaitingDigitalApproval, cycle 2, design version old | This file |
| 22 | Sample cycle 2 dispatched, then the second revision adds one garment fee of 130,000 | **Mismatch:** DigitalDesignApproved → SampleInPreparation → SampleShipped; quote 201 fee 130,000, total 6,360,000 (expected 6,360,000); accepting it 503 ORDER_UNAVAILABLE; order AwaitingDigitalApproval, cycle 3, design version old | This file |
| 23 | With a revision requested but no new design and quote, approving the rejected design again → refused (BR-015) | **Mismatch:** 200, order moved to DigitalDesignApproved on the rejected design | This file |
| 24 | Final sample dispatched; the Customer approves it → PendingContract | DigitalDesignApproved → SampleInPreparation → SampleShipped → PendingContract | This file |
| 25 | Signing before a contract exists → 409 CONTRACT_NOT_READY; generating without a template → 422 TEMPLATE_REQUIRED | 409 CONTRACT_NOT_READY; 422 TEMPLATE_REQUIRED | This file |
| 26 | Sales Admin generates the contract, then regenerates it: version 2 is Ready and version 1 Superseded, total equals the order | 200 v1; 200 v2; v2 Ready, v1 Superseded; total 6,230,000 | This file |
| 27 | The Customer downloads the contract PDF and its SHA-256 equals the stored hash | 143554 bytes, %PDF- header, hash equal | This file |
| 28 | Signing is refused with a wrong password (403), another name (422), no signing code (422) or the superseded version (409) | 403 REAUTH_FAILED; 422 NAME_MISMATCH; 422 CHALLENGE_REQUIRED; 409 CONTRACT_CHANGED | This file |
| 29 | With password and matching name the contract is Signed → AwaitingDeposit; deposit 50% rounded down plus balance equals the total | challenge 200; 200 AwaitingDeposit, deposit 3,115,000 + balance 3,115,000 = 6,230,000 | This file |
| 30 | Customer and Staff show the same order; no payment exists and the balance cannot be paid yet (409) | all compared fields equal; status AwaitingDeposit, cycle 4, payments 0; 409 PAYMENT_NOT_AVAILABLE | This file |
| 31 | The Customer cancels before the deposit: no reason → 422, stale version → 409, then Cancelled with no refund; a second cancel and a deposit → 409 | 422 CANCELLATION_REASON_REQUIRED; 409 VERSION_CONFLICT; Cancelled, refunds 0; 409 CANCEL_NOT_ALLOWED; 409 PAYMENT_NOT_AVAILABLE | This file |
| 32 | Final state: Cancelled on both sites, signed contract Voided, earlier contract still on record, no payments | Customer Cancelled, Staff Cancelled; v2 Voided, v1 Superseded; payments 0 | This file |
| 33 | Cleanup: orders left open by a failed check are cancelled | SO-2026-0072 Cancelled | This file |

## Cleanup and final data checks

ORDER-A (Individual), ORDER-B (Business Buyer), ORDER-C (requested sample, when created) and any order created by a failed check end Cancelled (terminal, kept). Their contracts are Voided. No payment attempt exists. The synthetic design and its versions stay in the demo Customer's gallery. Sessions signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.
- Writes to the shared class database, all synthetic: one design, quotes (expire after 30 minutes), the orders above with samples, contracts and PDFs in Storage, order events and in-app notifications. Cancelled orders count in the December S47 report.
- One read of each generated contract PDF from Storage through the app's signed link; the link is not recorded.
