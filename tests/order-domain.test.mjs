import test from "node:test";
import assert from "node:assert/strict";
import { balanceDueVnd, canAdvanceOrder, canCancelMvpOrder, depositDueVnd, orderDesignSnapshotMatches } from "../packages/domain/orders/model.ts";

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

test("MFG-06 BR-019 allows cancellation only before a successful deposit", () => {
  assert.equal(canCancelMvpOrder("AwaitingDeposit", false), true);
  assert.equal(canCancelMvpOrder("AwaitingDeposit", true), false);
  assert.equal(canCancelMvpOrder("Confirmed", false), false);
  assert.equal(canCancelMvpOrder("Completed", false), false);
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
