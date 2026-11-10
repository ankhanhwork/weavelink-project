import test from "node:test";
import assert from "node:assert/strict";
import { workingDate, readinessCalendar, capacityEstimate, flexibleIncentiveVnd, runEconomics, programmeEconomics, flexibleEligible } from "../packages/domain/production/planning.ts";

test("MFG-10 §5.3: working dates are Monday–Friday and counted inclusively from day 1", () => {
  assert.equal(workingDate("2026-09-28", 1), "2026-09-28"); // Monday
  assert.equal(workingDate("2026-10-03", 1), "2026-10-05"); // Saturday rolls to Monday
  assert.equal(workingDate("2026-09-28", 7), "2026-10-06");
  assert.throws(() => workingDate("2026-02-30", 1), RangeError);
  assert.throws(() => workingDate("2026-09-28", 0), RangeError);
});

test("MFG-10 §5.3 example: readiness Monday 2026-09-28 gives day 7, day 8 and the 15–21 range", () => {
  const c = readinessCalendar("2026-09-28T03:00:00Z");
  assert.equal(c.readiness_day_1, "2026-09-28");
  assert.equal(c.last_waiting_date, "2026-10-06");
  assert.equal(c.production_window_first_date, "2026-10-07");
  assert.equal(c.earliest_completion_date, "2026-10-16");
  assert.equal(c.production_due_date, "2026-10-26");
  assert.equal(c.wait_end_exclusive_at, "2026-10-06T17:00:00.000Z"); // midnight 2026-10-07 in Asia/Ho_Chi_Minh
  assert.equal(c.production_due_end_exclusive_at, "2026-10-26T17:00:00.000Z");
});

test("MFG-10 BR-002: readiness uses the Asia/Ho_Chi_Minh local date and weekend readiness rolls forward", () => {
  assert.equal(readinessCalendar("2026-10-03T05:00:00Z").readiness_day_1, "2026-10-05"); // Saturday local
  assert.equal(readinessCalendar("2026-09-27T18:00:00Z").readiness_day_1, "2026-09-28"); // Sunday 18:00Z is Monday 01:00 local
  assert.equal(readinessCalendar("2026-09-25T17:30:00Z").readiness_day_1, "2026-09-28"); // Friday 17:30Z is Saturday local
});

test("MFG-10 BR-005: required workdays, flexible estimate max(8,…) and >14 is infeasible, never clamped", () => {
  assert.deepEqual(capacityEstimate(350, 50), { required_workdays: 7, estimated_production_workdays: 8, feasible: true });
  assert.deepEqual(capacityEstimate(350, 20), { required_workdays: 18, estimated_production_workdays: 18, feasible: false });
  assert.deepEqual(capacityEstimate(200, 50), { required_workdays: 4, estimated_production_workdays: 8, feasible: true });
  assert.deepEqual(capacityEstimate(700, 50), { required_workdays: 14, estimated_production_workdays: 14, feasible: true });
  assert.throws(() => capacityEstimate(100, 0), RangeError);
  assert.throws(() => capacityEstimate(0, 50), RangeError);
});

test("MFG-10 BR-001: flexible incentive is floor(5% of merchandise) capped at 250000 VND", () => {
  assert.equal(flexibleIncentiveVnd(1_750_000), 87_500);
  assert.equal(flexibleIncentiveVnd(1_000_019), 50_000);
  assert.equal(flexibleIncentiveVnd(5_000_000), 250_000);
  assert.equal(flexibleIncentiveVnd(20_000_000), 250_000);
  assert.throws(() => flexibleIncentiveVnd(-1), RangeError);
});

test("MFG-10 §5.4 scenarios A, B and C match the published modeled values", () => {
  assert.deepEqual(runEconomics({ kind: "BaseRun", members: 3, incentives: [0, 0] }),
    { avoided_setups: 2, gross_vnd: 780_000, coordination_vnd: 90_000, incentives_vnd: 0, net_vnd: 690_000, avoided_labor_hours: 12 });
  assert.deepEqual(runEconomics({ kind: "NewSewingGroup", members: 4, incentives: [250_000, 250_000, 250_000, 250_000] }),
    { avoided_setups: 3, gross_vnd: 1_170_000, coordination_vnd: 90_000, incentives_vnd: 1_000_000, net_vnd: 80_000, avoided_labor_hours: 18 });
  assert.deepEqual(runEconomics({ kind: "Individual", members: 1, incentives: [250_000] }),
    { avoided_setups: 0, gross_vnd: 0, coordination_vnd: 0, incentives_vnd: 250_000, net_vnd: -250_000, avoided_labor_hours: 0 });
  assert.throws(() => runEconomics({ kind: "NewSewingGroup", members: 1, incentives: [0] }), RangeError);
});

test("MFG-10 §5.4 100-order programme illustration sums to 9,600,000 VND", () => {
  const runs = [
    ...Array.from({ length: 20 }, () => ({ kind: "BaseRun", members: 3, incentives: [0, 0] })),
    ...Array.from({ length: 10 }, () => ({ kind: "NewSewingGroup", members: 4, incentives: [250_000, 250_000, 250_000, 250_000] })),
    ...Array.from({ length: 20 }, () => ({ kind: "Individual", members: 1, incentives: [250_000] })),
  ];
  assert.deepEqual(programmeEconomics(runs), { gross_vnd: 27_300_000, coordination_vnd: 2_700_000, incentives_vnd: 15_000_000, net_vnd: 9_600_000 });
});

test("MFG-10 BR-004: flexible terms only for an enabled product within MOQ..threshold with a feasible saved capacity", () => {
  const base = { merge_enabled: true, min_order_quantity: 10, small_order_max_quantity: 200, quantity: 100, daily_output_capacity: 45, fitting_open_run: false };
  assert.equal(flexibleEligible(base), true);
  assert.equal(flexibleEligible({ ...base, merge_enabled: false }), false);
  assert.equal(flexibleEligible({ ...base, quantity: 201 }), false);
  assert.equal(flexibleEligible({ ...base, quantity: 9 }), false);
  assert.equal(flexibleEligible({ ...base, daily_output_capacity: null }), false);
  assert.equal(flexibleEligible({ ...base, quantity: 200, daily_output_capacity: 10 }), false); // 20 workdays > 14
  assert.equal(flexibleEligible({ ...base, fitting_open_run: true }), false);
});

test("MFG-10 BR-001/MFG-06 BR-012: the flexible discount applies once to merchandise only, never to shipping, tax or design fee", async () => {
  const { quoteTotals } = await import("../packages/domain/production/planning.ts");
  assert.deepEqual(quoteTotals({ merchandise_subtotal_vnd: 2_800_000, shipping_vnd: 30_000, tax_vnd: 0, design_fee_vnd: 0, merge_opt_in: true }),
    { merge_discount_vnd: 140_000, total_vnd: 2_690_000 }); // S31 mockup example
  assert.deepEqual(quoteTotals({ merchandise_subtotal_vnd: 2_800_000, shipping_vnd: 30_000, tax_vnd: 0, design_fee_vnd: 300_000, merge_opt_in: false }),
    { merge_discount_vnd: 0, total_vnd: 3_130_000 });
  assert.deepEqual(quoteTotals({ merchandise_subtotal_vnd: 9_000_000, shipping_vnd: 30_000, tax_vnd: 0, design_fee_vnd: 500_000, merge_opt_in: true }),
    { merge_discount_vnd: 250_000, total_vnd: 9_280_000 });
});
