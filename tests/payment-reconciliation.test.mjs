import test from "node:test";
import assert from "node:assert/strict";
import { maskedReference, reconciliationSummary } from "../packages/domain/orders/payments.ts";

test("S42: reconciliation sums only succeeded refunds and owes a refund only on a cancelled order", () => {
  const paid = { status: "Succeeded", amount_vnd: "840000" };
  assert.deepEqual(reconciliationSummary(paid, [{ status: "Failed", amount_vnd: 840000 }], true), { received_vnd: 840000, refunded_vnd: 0, outstanding_refund_vnd: 840000 });
  assert.deepEqual(reconciliationSummary(paid, [{ status: "Succeeded", amount_vnd: 840000 }], true), { received_vnd: 840000, refunded_vnd: 840000, outstanding_refund_vnd: 0 });
  assert.deepEqual(reconciliationSummary(paid, [], false), { received_vnd: 840000, refunded_vnd: 0, outstanding_refund_vnd: 0 });
  assert.deepEqual(reconciliationSummary({ status: "Pending", amount_vnd: 840000 }, [], true), { received_vnd: 0, refunded_vnd: 0, outstanding_refund_vnd: 0 });
});

test("S41: references are masked to the last four characters", () => {
  assert.equal(maskedReference("5b8e0000-0000-0000-0000-00000000c210"), "SIM••••••C210");
});

test("fees kept from the deposit are not an outstanding refund", () => {
  const paid = { status: "Succeeded", amount_vnd: 1437500 };
  assert.deepEqual(reconciliationSummary(paid, [{ status: "Succeeded", amount_vnd: 1192500 }], true, 245000), { received_vnd: 1437500, refunded_vnd: 1192500, outstanding_refund_vnd: 0 });
  assert.deepEqual(reconciliationSummary(paid, [], true, 245000), { received_vnd: 1437500, refunded_vnd: 0, outstanding_refund_vnd: 1192500 });
});
