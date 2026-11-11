import test from "node:test";
import assert from "node:assert/strict";
import { autoConfirmAt, balanceDueVnd, balanceOverdue, canAdvanceOrder, canCancelOrder, depositDueVnd, orderDesignSnapshotMatches, refundsDue } from "../packages/domain/orders/model.ts";

test("MFG-06/07 gates prevent skipped payment, receipt and completion transitions", () => {
  assert.equal(canAdvanceOrder("SampleShipped", "PendingContract"), false);
  assert.equal(canAdvanceOrder("SampleShipped", "PendingContract", { approvedSample: true }), true);
  assert.equal(canAdvanceOrder("AwaitingDeposit", "Confirmed"), false);
  assert.equal(canAdvanceOrder("AwaitingDeposit", "Confirmed", { verifiedDeposit: true }), true);
  assert.equal(canAdvanceOrder("Shipped", "DeliveredAwaitingBalance"), false);
  assert.equal(canAdvanceOrder("Shipped", "DeliveredAwaitingBalance", { verifiedReceipt: true }), true);
  assert.equal(canAdvanceOrder("DeliveredAwaitingBalance", "Completed"), false);
  assert.equal(canAdvanceOrder("DeliveredAwaitingBalance", "Completed", { balanceDueVnd: 0 }), true);
  assert.equal(canAdvanceOrder("DeliveredAwaitingBalance", "Completed", { settledBalance: true }), true);
  assert.equal(canAdvanceOrder("AwaitingDigitalApproval", "PendingContract", { verifiedDeposit: true }), false);
});

test("MFG-07 US-2 allows cancellation through Confirmed and rejects it from InProduction", () => {
  for (const state of ["AwaitingDigitalApproval", "DigitalDesignApproved", "SampleInPreparation", "SampleShipped", "PendingContract", "AwaitingDeposit", "Confirmed"]) assert.equal(canCancelOrder(state), true, state);
  for (const state of ["InProduction", "Shipped", "DeliveredAwaitingBalance", "Completed", "Cancelled"]) assert.equal(canCancelOrder(state), false, state);
});

test("MFG-06 BR-013 refunds each captured payment once and retries only failed refunds", () => {
  const paid = { payment_attempt_id: "p1", status: "Succeeded", amount_vnd: 890000 };
  assert.deepEqual(refundsDue([paid, { payment_attempt_id: "p2", status: "Failed", amount_vnd: 890000 }, { payment_attempt_id: "p3", status: "Pending", amount_vnd: 1 }], []), [{ payment_attempt_id: "p1", amount_vnd: 890000 }]);
  assert.deepEqual(refundsDue([paid], [{ payment_attempt_id: "p1", status: "Pending" }]), []);
  assert.deepEqual(refundsDue([paid], [{ payment_attempt_id: "p1", status: "Succeeded" }]), []);
  assert.deepEqual(refundsDue([paid], [{ payment_attempt_id: "p1", status: "Failed" }]), [{ payment_attempt_id: "p1", amount_vnd: 890000 }]);
  assert.deepEqual(refundsDue([paid], [{ payment_attempt_id: "p1", status: "Failed" }, { payment_attempt_id: "p1", status: "Succeeded" }]), []);
});

test("MFG-06 calculates exact integer VND deposit and balance amounts", () => {
  assert.equal(depositDueVnd(1_000_001, 50), 500_000);
  assert.equal(balanceDueVnd(1_000_001, 500_000, 1), 500_000);
  assert.equal(balanceDueVnd(500, 500, 0), 0);
  assert.throws(() => depositDueVnd(1.5, 50), RangeError);
  assert.throws(() => depositDueVnd(100, 101), RangeError);
  assert.throws(() => balanceDueVnd(100, 80, 21), RangeError);
});

test("R4 rejects approval when the order design or published product snapshot is stale", () => {
  const order = { designVersionId: "design-v1", productVersionId: "product-v1" };
  assert.equal(orderDesignSnapshotMatches(order, { designVersionId: "design-v1", productVersionId: "product-v1", productStatus: "Published", productVersion: 2, currentProductVersion: 2 }), true);
  assert.equal(orderDesignSnapshotMatches(order, { designVersionId: "design-v2", productVersionId: "product-v1", productStatus: "Published", productVersion: 2, currentProductVersion: 2 }), false);
  assert.equal(orderDesignSnapshotMatches(order, { designVersionId: "design-v1", productVersionId: "product-v1", productStatus: "Published", productVersion: 1, currentProductVersion: 2 }), false);
  assert.equal(orderDesignSnapshotMatches(order, { designVersionId: "design-v1", productVersionId: "product-v1", productStatus: "Hidden", productVersion: 2, currentProductVersion: 2 }), false);
  assert.equal(orderDesignSnapshotMatches(order, null), false);
});

test("MFG-06 BR-007/BR-014 receipt auto-confirmation and Overdue substate", () => {
  assert.equal(autoConfirmAt("2026-11-10T17:00:00.000Z"), "2026-11-13T17:00:00.000Z");
  const due = { status: "DeliveredAwaitingBalance", balance_due_vnd: 1415000, balance_due_at: "2026-11-18T08:00:00.000Z" };
  assert.equal(balanceOverdue(due, new Date("2026-11-18T07:59:59.999Z")), false);
  assert.equal(balanceOverdue(due, new Date("2026-11-18T08:00:00.000Z")), true);
  assert.equal(balanceOverdue({ ...due, balance_due_vnd: 0 }, new Date("2026-12-01T00:00:00Z")), false);
  assert.equal(balanceOverdue({ ...due, status: "Completed" }, new Date("2026-12-01T00:00:00Z")), false);
  assert.equal(balanceOverdue({ ...due, balance_due_at: null }, new Date("2026-12-01T00:00:00Z")), false);
});
