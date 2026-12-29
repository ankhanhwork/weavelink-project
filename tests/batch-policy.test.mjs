import {test} from "node:test";
import assert from "node:assert/strict";
import {DEFAULT_RULES,batchEstimate,joinDelivery,signBy,sharedGap,batchDelivery,batchFloor,batchMaximum,canConfirm,closingDate,eligibleTargets,sewTogether,extendedClosing,sampleResponseDue,settleDecision,signingDeadline} from "../packages/domain/production/batch.ts";

test("targets are above the order quantity and within five sewing days", () => {
  assert.deepEqual(eligibleTargets(20, 120), [50, 100, 300]);
  assert.deepEqual(eligibleTargets(60, 120), [100, 300]);
  assert.deepEqual(eligibleTargets(150, 120), [300]);
  assert.deepEqual(eligibleTargets(20, 50), [50, 100]);
  assert.deepEqual(eligibleTargets(9, 120), []);
  assert.deepEqual(eligibleTargets(300, 120), []);
  assert.equal(batchFloor(100), 70);
  assert.equal(batchMaximum(50), 250);
});

test("delivery and closing dates fit the needed-by date", () => {
  // Fri 2026-12-25 close: sign Mon 28, sew 1 day Tue 29, finish 1 day Wed 30.
  assert.equal(batchDelivery("2026-12-25", 100, 120, 1), "2026-12-30");
  assert.equal(signingDeadline("2026-12-25"), "2026-12-28");
  assert.equal(closingDate("2026-12-18", "2027-01-31", 100, 120, 1), "2026-12-25");
  const t = closingDate("2026-12-18", "2026-12-28", 100, 120, 1);
  assert.ok(t && batchDelivery(t, 100, 120, 1) <= "2026-12-28");
  assert.equal(closingDate("2026-12-18", "2026-12-21", 100, 120, 1), null);
});

test("batches close on ready quantity or at the deadline, else fall short", () => {
  const b = (ready, closes_on="2026-12-25", ready_orders=3) => ({status: "Open", target: 100, closes_on, ready, ready_orders});
  assert.equal(settleDecision(b(100), "2026-12-20"), "close");
  assert.equal(settleDecision(b(80), "2026-12-20"), null);
  assert.equal(settleDecision(b(70), "2026-12-26"), "close");
  assert.equal(settleDecision(b(69), "2026-12-26"), "shortfall");
  assert.equal(settleDecision({...b(100), status: "Signing"}, "2026-12-26"), null);
  // Fewer than the minimum number of orders never closes a batch, even at the target, and falls short at the deadline.
  assert.equal(settleDecision(b(100, "2026-12-25", 2), "2026-12-20"), null);
  assert.equal(settleDecision(b(100, "2026-12-25", 2), "2026-12-26"), "shortfall");
});

test("runs are confirmed only after signing at or above the floor; one extension must fit", () => {
  const s = (signed, today, signed_orders = 3) => canConfirm({status: "Signing", target: 100, signing_deadline: "2026-12-28", signed, signed_orders}, today);
  assert.equal(s(70, "2026-12-28"), false);
  assert.equal(s(70, "2026-12-29"), true);
  assert.equal(s(69, "2026-12-29"), false);
  assert.equal(s(70, "2026-12-29", 2), false);
  assert.equal(extendedClosing("2026-12-25", 80, 120, 1, "2027-01-31"), "2027-01-01");
  assert.equal(extendedClosing("2026-12-25", 80, 120, 1, "2026-12-31"), null);
});

test("a delivered sample must be answered by the end of the next working day", async () => {
  const {sampleResponseDue} = await import("../packages/domain/production/batch.ts");
  assert.equal(sampleResponseDue("2026-12-17"), "2026-12-18T23:59:59+07:00"); // Thursday -> Friday
  assert.equal(sampleResponseDue("2026-12-18"), "2026-12-21T23:59:59+07:00"); // Friday -> Monday
});

test("saved rules change targets, floor, windows and non-working days", () => {
  const r = { ...DEFAULT_RULES, targets: [30, 80], floorPercent: 60, signingWorkdays: 2, holidays: ["2027-01-04"] };
  assert.deepEqual(eligibleTargets(20, 100, r), [30, 80]);
  assert.deepEqual(eligibleTargets(80, 100, r), []);
  assert.equal(batchFloor(80, r), 48);
  assert.equal(batchMaximum(100, { ...r, maxSewingDays: 3 }), 300);
  // Friday 2027-01-01 close: Mon 01-04 is a holiday, so the 2-day signing window ends Wed 01-06.
  assert.equal(signingDeadline("2027-01-01", r), "2027-01-06");
  assert.equal(signingDeadline("2027-01-01"), "2027-01-04");
  assert.equal(sampleResponseDue("2027-01-01", r), "2027-01-05T23:59:59+07:00");
  assert.ok(batchDelivery("2027-01-01", 50, 100, 1, r) > batchDelivery("2027-01-01", 50, 100, 1));
  assert.equal(sharedGap(-10000), -6000);
  assert.equal(sharedGap(-10000, { ...r, customerSharePct: 100 }), -10000);
});

test("a paid lone order is offered to a run only with the same key, room and due date", () => {
  const batch = { key: "polo|cotton|navy", status: "Signing", closes_on: "2026-12-21", closed_on: "2026-12-21", daily: 120, finishing: 1, garments: 45, maximum: 600, earliest_needed_by: null };
  const order = { order_id: "o1", order_number: "SO-1", quantity: 60, key: "polo|cotton|navy", due: "2026-12-31" };
  const [hit] = sewTogether(batch, [order], "2026-12-22");
  assert.equal(hit.fits, true);
  assert.equal(sewTogether(batch, [{ ...order, due: "2026-12-23" }], "2026-12-22")[0].fits, false);
  assert.equal(sewTogether(batch, [{ ...order, key: "polo|cotton|black" }, { ...order, quantity: 600 }], "2026-12-22").length, 0);
  assert.equal(sewTogether({ ...batch, status: "Shortfall" }, [order], "2026-12-22").length, 0);
  // A closed batch keeps its members' official date: no extra sewing day.
  assert.equal(sewTogether({ ...batch, closed_on: "2026-12-22", garments: batch.daily, committed: batch.daily }, [order], "2026-12-22")[0].delays_batch, true);
});

test("a batch that waits for its closing date still delivers by the date shown", () => {
  for (let n = 8; n <= 24; n++) {
    const need = new Date(Date.UTC(2027, 0, 4 + n)).toISOString().slice(0, 10), t = closingDate("2027-01-04", need, 100, 120, 1);
    if (!t) continue;
    const closed = new Date(Date.parse(t) + 86400000).toISOString().slice(0, 10);
    assert.ok(batchDelivery(closed, 100, 120, 1) <= need, need);
    assert.equal(batchEstimate(t, 100, 120, 1), batchDelivery(closed, 100, 120, 1));
  }
});

test("an order joins only with room for it, in time for itself and for the orders already in", () => {
  const b = { target: 100, closes_on: "2027-01-08", garments: 99, earliest: null }, eta = joinDelivery(b, 20, null, 120, 1);
  assert.equal(eta, batchEstimate("2027-01-08", 119, 120, 1));
  assert.equal(joinDelivery({ ...b, garments: 589 }, 49, null, 120, 1), null);
  assert.equal(joinDelivery(b, 20, "2027-01-11", 120, 1), null);
  // 99 more garments need a second sewing day, which an earlier member cannot take.
  assert.equal(joinDelivery({ ...b, earliest: eta }, 99, null, 120, 1), null);
  assert.equal(joinDelivery({ ...b, earliest: eta }, 20, null, 120, 1), eta);
  // A date already missed does not block orders that add no sewing day.
  assert.equal(joinDelivery({ ...b, earliest: "2027-01-08" }, 20, null, 120, 1), eta);
});

test("a short batch closes only while its members still receive in time; a late contract gets its own signing day", () => {
  const s = (o) => settleDecision({ status: "Shortfall", target: 50, closes_on: "2027-01-05", ready: 40, ready_orders: 3, in_time: true, ...o }, "2027-01-07");
  assert.equal(s({}), "close");
  assert.equal(s({ in_time: false }), null);
  assert.equal(s({ ready: 34 }), null);
  assert.equal(s({ ready_orders: 2 }), null);
  assert.equal(signBy("2027-01-05", null), "2027-01-05");
  assert.equal(signBy("2027-01-05", "2027-01-04"), "2027-01-05");
  assert.equal(signBy("2027-01-05", "2027-01-07"), "2027-01-08");
});
