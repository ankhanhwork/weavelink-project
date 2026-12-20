# SYS-E2E-001 · run-002 · Cancellation and refund across both sites

- Cycle / application / test type / method: Cycle 3 / Storefront and Staff (shared) / Retest / 03_e2e
- Requirement and case revision: [MFG-06](../../../../../../../docs/spec/specs/spec-MFG-06.md) BR-006, BR-013 and US-5; [MFG-07](../../../../../../../docs/spec/specs/spec-MFG-07.md) US-2; [MFG-09](../../../../../../../docs/spec/specs/spec-MFG-09.md) BR-001; [S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) TR-05; [S35](../../../../../../../docs/spec/screens/S35-customer-order-detail.md); [S37](../../../../../../../docs/spec/screens/S37-staff-order-detail.md). Full-system rules: the MVP rule BR-019 (no cancellation after the deposit) does not apply to this build. Case revision 2026-12-18
- Started / finished / time zone / tester: 2026-12-18 01:50:14 (+07:00) to 2026-12-18 01:52:48 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `97b68bb`, no local application changes. Script [tests/e2e/sys-e2e-001.e2e.mjs](../../../../../../../tests/e2e/sys-e2e-001.e2e.mjs) at `97b68bb` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: UAT Customer (`customer@dony.com`) and demo Sales Admin in separate browser sessions; SALES-B (`demo.user02`) through the API for one refusal
- Preconditions and fixture aliases: Both local apps running. The Customer has an earlier order whose design is still orderable. Chromium 159.0.8154.6, 1440 × 900, English interface. Orders are created, contracted and signed through the same local APIs; payment, cancellation and refund are done on screen
- Command or manual procedure: `RUN_DIR=<this run folder> npx playwright test -c tests/e2e/playwright.config.mjs sys-e2e-001` from the repository root
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-18/result.md), which stopped at step 11 on a script error
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Customer and Sales Admin sign in. ORDER-P: 10 garments, contract signed → AwaitingDeposit with a 50% deposit due | SO-2026-0085 AwaitingDeposit, total 1,330,000, deposit 665,000 (expected 665,000); open lead at LEAD_IN | [01_awaiting-deposit.png](01_awaiting-deposit.png) |
| 2 | A failed deposit payment takes no money: the order stays AwaitingDeposit, the lead is not won, and a retry is offered | AwaitingDeposit; captured 0; attempts Failed; lead LEAD_IN; "Retry demo payment" shown | [02_deposit-failed.png](02_deposit-failed.png) |
| 3 | The retry succeeds → ORDER-P is Confirmed on both sites and the open lead becomes Closed Won by itself (S27 D-05) | Customer "Deposit received"; Staff Confirmed; captured 665,000; attempts Failed,Succeeded; lead CLOSED_WON | [03_deposit-paid.png](03_deposit-paid.png) |
| 4 | Cancel panel states a full refund without a fee and needs a reason; a blank reason or a stale version is refused by the server (422, 409) | "Your captured payment of 665.000 VND will be refunded in full to the original method. No cancellation fee is deducted. (…"; button disabled without a reason; 422 CANCELLATION_REASON_REQUIRED; 409 VERSION_CONFLICT | [04_cancel-panel.png](04_cancel-panel.png) |
| 5 | Customer confirms → back to My orders; ORDER-P is Cancelled with one Pending refund of the whole deposit | Reason shown true; Refund (simulated) Pending 665.000 VND; no cancel or pay action | [05_customer-cancelled.png](05_customer-cancelled.png) |
| 6 | After cancellation: a second cancel, a new deposit and starting production → 409; a Sales cannot settle the refund (403); a failure needs a reason (422) | cancel again 409 CANCEL_NOT_ALLOWED; pay 409 PAYMENT_NOT_AVAILABLE; start production 409 ORDER_ACTION_NOT_ALLOWED; second refund request 409 NO_REFUND_DUE; Sales settles 403 FORBIDDEN; failure without reason 422 INVALID_REFUND_OUTCOME; refunds Pending | This file |
| 7 | Staff sees the cancellation with its reason and the same Pending amount, then records a refund failure → Failed with the cause | Cancelled from Confirmed · Reason: Khách đổi kế hoạch, không cần áo nữa.; Refund · requested 01:51:17 18/12/2026 Ngân hàng mô phỏng từ chối. Failed 665.000 ₫ | [06_refund-failed.png](06_refund-failed.png) |
| 8 | Staff retries → one new Pending refund; recording success leaves nothing more to do, and a settled refund is final (409) | Failed,Pending → Failed,Succeeded; settle again 409 REFUND_ALREADY_SETTLED; request again 409 NO_REFUND_DUE | [07_refund-succeeded.png](07_refund-succeeded.png) |
| 9 | Both sites agree on ORDER-P: Cancelled from Confirmed, refunded equals captured, contract Voided, and the lead stays Closed Won (TR-05) | Customer: Deposit (simulated) Failed 665.000 VND; Deposit (simulated) Succeeded 665.000 VND; Refund (simulated) Ngân hàng mô phỏng từ chối. Failed 665.000 VND; Refund (simulated) Succeeded 665.000 VND. Staff: Cancelled from Confirmed, captured 665,000, refunded 665,000, contract Voided; lead CLOSED_WON | [08_customer-refunded.png](08_customer-refunded.png) |
| 10 | Payment transactions list both deposit attempts of ORDER-P; only the captured one carries a Succeeded refund | SO-2026-0085 Deposit 665.000 Succeeded Succeeded 01:51:09 18/12/2026 SIM••••••9DFC •••; SO-2026-0085 Deposit 665.000 Failed — — SIM••••••B013 ••• | [09_transactions.png](09_transactions.png) |
| 11 | ORDER-L: the Customer starts a deposit and leaves it pending; Sales Admin cancels with a reason → Cancelled, no refund because nothing was captured | SO-2026-0086: "No payment has been captured; no refund is needed."; Cancelled from AwaitingDeposit; attempts Pending; refunds none; contract Voided | [10_staff-cancelled.png](10_staff-cancelled.png) |
| 12 | The pending deposit then succeeds late → the money is recorded, ORDER-L stays Cancelled and a full refund is requested by itself (BR-006) | Customer Cancelled, Staff Cancelled; captured 665,000; refunds Pending 665,000; late deposit event true | [11_late-deposit.png](11_late-deposit.png) |
| 13 | Staff records that refund as successful → ORDER-L: refunded equals captured | captured 665,000, refunded 665,000, Cancelled | [12_late-refunded.png](12_late-refunded.png) |
| 14 | Cleanup: the design request that opened the lead ends Cancelled | Cancelled | This file |

## Cleanup and final data checks

ORDER-P and ORDER-L end Cancelled with every captured deposit refunded (simulated). Their contracts are Voided. The Customer's lead ends Closed Won and stays so, as TR-05 requires. Nothing is deleted. Sessions signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.
- Writes to the shared class database, all synthetic: two orders with contracts and PDFs, a design request with its lead when none was open, three deposit attempts, three refunds, and the related events and notices. No bank or VNPay is contacted.
- A refusal to cancel from InProduction onward is not run here, because it would leave an order in production. C3-11 covers it.
- Desktop Chromium only.
