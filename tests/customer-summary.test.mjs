import test from "node:test";
import assert from "node:assert/strict";
import { customerSummary, isActiveOrder, orderValue } from "../apps/staff/src/lib/customer-summary.ts";

test("Customer totals count settled money only and skip cancelled orders", () => {
  const orders = [
    { order_id: "a", status: "InProduction", total_vnd: "1000", contract_total_vnd: "1200", created_at: "2026-12-01T00:00:00Z" },
    { order_id: "b", status: "Completed", total_vnd: 500, contract_total_vnd: null, created_at: "2026-12-05T00:00:00Z" },
    { order_id: "c", status: "Cancelled", total_vnd: 900, contract_total_vnd: null, created_at: "2026-12-03T00:00:00Z" },
  ];
  const payments = [
    { order_id: "a", amount_vnd: "400", status: "Succeeded" },
    { order_id: "a", amount_vnd: 300, status: "Failed" },
    { order_id: "b", amount_vnd: 500, status: "Succeeded" },
    { order_id: "c", amount_vnd: 200, status: "Succeeded" },
  ];
  const refunds = [{ order_id: "c", amount_vnd: 200, status: "Succeeded" }, { order_id: "a", amount_vnd: 100, status: "Pending" }];
  assert.deepEqual(customerSummary(orders, payments, refunds), {
    totalPaid: 900, lifetimeValue: 1700, averageOrder: 850, orderCount: 2, activeCount: 1, cancelledCount: 1,
    outstanding: 800, lastOrderAt: "2026-12-05T00:00:00.000Z",
  });
  assert.equal(orderValue(orders[0]), 1200);
  assert.equal(isActiveOrder("Completed"), false);
});

test("A customer without orders has empty totals", () => {
  assert.deepEqual(customerSummary([], [], []), { totalPaid: 0, lifetimeValue: 0, averageOrder: 0, orderCount: 0, activeCount: 0, cancelledCount: 0, outstanding: 0, lastOrderAt: null });
});
