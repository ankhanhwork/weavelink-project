import {test} from "node:test";
import assert from "node:assert/strict";
import {requestRefunds} from "../packages/domain/orders/cancellation.ts";

// Fake pg client: returns a captured deposit, no refunds yet, and records every refund insert.
function fakeClient(payments) {
  const refundInserts = [];
  return {
    refundInserts,
    async query(sql, params = []) {
      if (sql.includes("from app_private.payment_attempts where order_id")) return {rows: payments};
      if (sql.includes("from app_private.order_refunds where order_id")) return {rows: []};
      if (sql.startsWith("insert into app_private.order_refunds")) { refundInserts.push(params[2]); return {rows: [{refund_id: "r1"}]}; }
      return {rows: [{event_id: "e1", outbox_event_id: "o1"}], rowCount: 0};
    },
  };
}
const deposit = {payment_attempt_id: "p1", status: "Succeeded", amount_vnd: 1_000_000, purpose: "DEPOSIT"};

test("fees kept from the deposit reduce the refund", async () => {
  const c = fakeClient([deposit]);
  await requestRefunds(c, "actor", "order", 245_000);
  assert.deepEqual(c.refundInserts, [755_000]);
});

test("without retained fees the deposit is refunded in full", async () => {
  const c = fakeClient([deposit]);
  await requestRefunds(c, "actor", "order");
  assert.deepEqual(c.refundInserts, [1_000_000]);
});

test("retention never leaves a refund below 1 VND", async () => {
  const c = fakeClient([deposit]);
  await requestRefunds(c, "actor", "order", 5_000_000);
  assert.deepEqual(c.refundInserts, [1]);
});
