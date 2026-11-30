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

test("MFG-10 §5.3: a run is allocated against residual daily capacity left by approved runs on the same profile", async () => {
  const { allocateRun } = await import("../packages/domain/production/planning.ts");
  // 350 garments at 50/day on an empty ledger: Mon 2026-09-28 … Tue 2026-10-06 (7 working days).
  assert.deepEqual(allocateRun(50, [], "2026-09-28", 350), { first_date: "2026-09-28", finish_date: "2026-10-06", workday_span: 7 });
  // Another approved run of 300 from the same start uses 6 full days, so the new run starts on day 7 and spans 13 working days.
  assert.deepEqual(allocateRun(50, [{ start: "2026-09-28", quantity: 300 }], "2026-09-28", 350), { first_date: "2026-10-06", finish_date: "2026-10-14", workday_span: 13 });
  // Partial residual is reused, never double-booked: 30 used on day 1 leaves 20.
  assert.deepEqual(allocateRun(50, [{ start: "2026-09-28", quantity: 30 }], "2026-09-28", 70), { first_date: "2026-09-28", finish_date: "2026-09-29", workday_span: 2 });
  // Weekend start rolls forward.
  assert.equal(allocateRun(50, [], "2026-10-03", 50).first_date, "2026-10-05");
  assert.throws(() => allocateRun(0, [], "2026-09-28", 10), RangeError);
});

test("MFG-10 §5.4/S46 economics: a flexible pair at the cap is −200,000 VND", async () => {
  const { runEconomics } = await import("../packages/domain/production/planning.ts");
  assert.equal(runEconomics({ kind: "NewSewingGroup", members: 2, incentives: [250_000, 250_000] }).net_vnd, -200_000);
});

test("Owner decision: a standard order's production commitment is 7 calendar days after the verified deposit (local date)", async () => {
  const { standardDueDate } = await import("../packages/domain/production/planning.ts");
  assert.equal(standardDueDate("2026-11-10T14:02:01Z"), "2026-11-17");
  assert.equal(standardDueDate("2026-11-10T18:00:00Z"), "2026-11-18"); // already 11 Nov in Asia/Ho_Chi_Minh
});

test("MFG-10 FR-004: existing open runs come first, then flexible groups of at least two, then expiry approvals; nothing is reserved", async () => {
  const { recommend } = await import("../packages/domain/production/planning.ts");
  const order = (id, o = {}) => ({ order_id: id, quantity: 100, flexible: true, incentive_vnd: 250_000, profile_id: "P", capacity: 50, due_date: "2026-12-08", wait_end_exclusive_at: "2026-11-18T17:00:00.000Z", ...o });
  const run = { batch_id: "B", profile_id: "P", status: "ScheduledOpen", start: "2026-11-11", quantity: 100, members: [{ order_id: "M", due_date: "2026-11-20", flexible: false, incentive_vnd: 0 }] };
  const r = recommend({ today: "2026-11-11", now: "2026-11-11T03:00:00Z", candidates: [order("A", { flexible: false, incentive_vnd: 0, due_date: "2026-11-18" }), order("F1"), order("F2"), order("X", { profile_id: null, capacity: null })], runs: [run] });
  assert.deepEqual(r.additions.map(a => [a.batch_id, a.order_id]), [["B", "A"], ["B", "F1"], ["B", "F2"]]);
  assert.ok(r.additions.every(a => a.finish_date <= "2026-11-18"));
  assert.deepEqual(r.excluded.map(e => [e.order_id, e.reason]), [["X", "No shared capacity profile for this garment type and material."]]);
  // Without an open run the two flexible orders form one group; the standard order stays on its own committed schedule.
  const g = recommend({ today: "2026-11-11", now: "2026-11-11T03:00:00Z", candidates: [order("A", { flexible: false, incentive_vnd: 0 }), order("F1"), order("F2")], runs: [] });
  assert.equal(g.groups.length, 1);
  assert.deepEqual(g.groups[0].order_ids, ["F1", "F2"]);
  assert.equal(g.groups[0].economics.net_vnd, -200_000);
  assert.equal(g.groups[0].estimated_production_workdays, 8);
  assert.deepEqual(g.standard_individual, ["A"]);
  // A single flexible order cannot form a group; after its waiting window it needs Admin approval of an individual plan.
  const e = recommend({ today: "2026-11-19", now: "2026-11-19T03:00:00Z", candidates: [order("F1")], runs: [] });
  assert.equal(e.groups.length, 0);
  assert.deepEqual(e.approval_required, ["F1"]);
  // Capacity used by an approved run on the profile is subtracted, so an over-full group is infeasible and excluded.
  const full = recommend({ today: "2026-11-11", now: "2026-11-11T03:00:00Z", candidates: [order("F1", { quantity: 400 }), order("F2", { quantity: 400 })], runs: [{ ...run, status: "Locked", quantity: 500, members: [] }] });
  assert.equal(full.groups.length, 0);
});

test("MFG-10 BR-004/US-1.2: a quote fits an open run only if the amended run still meets every existing member's date", async () => {
  const { fitsOpenRun } = await import("../packages/domain/production/planning.ts");
  const open = { batch_id: "B", status: "ScheduledOpen", start: "2026-11-11", quantity: 100, min_due: "2026-11-18" };
  const today = "2026-11-11";
  assert.equal(fitsOpenRun(50, [open], 100, today), true);   // 200 garments finish 2026-11-16
  assert.equal(fitsOpenRun(50, [open], 300, today), false);  // 400 garments finish 2026-11-20, after 2026-11-18
  assert.equal(fitsOpenRun(50, [{ ...open, status: "Locked" }], 10, today), false); // locked runs take no additions
  // Another approved run on the profile is allocated first, so its slots are not reused.
  assert.equal(fitsOpenRun(50, [open, { batch_id: "C", status: "InProduction", start: "2026-11-11", quantity: 250, min_due: "2026-12-31" }], 100, today), false);
  assert.equal(fitsOpenRun(50, [], 100, today), false);
  assert.equal(fitsOpenRun(50, [{ ...open, quantity: 0, min_due: null }], 10, today), false); // emptied by cancellations
});

test("S46 late risk: approved, unstarted plans warn on a missed start or a finish past a committed date", async () => {
  const { planRisk } = await import("../packages/domain/production/planning.ts");
  const base = { today: "2026-11-23", start: "2026-11-25", started: false, workdays: 3, dues: ["2026-12-01"] };
  assert.equal(planRisk(base), null);
  assert.deepEqual(planRisk({ ...base, dues: ["2026-12-01", "2026-11-26"] }), { reason: "FinishAfterDue", earliest_finish: "2026-11-27", due_date: "2026-11-26" });
  assert.deepEqual(planRisk({ ...base, today: "2026-11-25", start: "2026-11-23", workdays: 2 }), { reason: "StartMissed", earliest_finish: "2026-11-26", due_date: "2026-12-01" });
  assert.equal(planRisk({ ...base, today: "2026-11-25", start: "2026-11-23", started: true }), null);
  // Individual plans have no scheduled start: count from today, skipping the weekend.
  assert.deepEqual(planRisk({ today: "2026-11-27", start: null, started: false, workdays: 3, dues: ["2026-11-30"] }), { reason: "FinishAfterDue", earliest_finish: "2026-12-01", due_date: "2026-11-30" });
});

test("S46 never offers a ScheduledOpen run whose start date has already passed", async () => {
  const { recommend } = await import("../packages/domain/production/planning.ts");
  const run = (start) => ({ batch_id: "r1", profile_id: "p1", kind: "BaseRun", status: "ScheduledOpen", start, quantity: 0, members: [] });
  const candidates = [{ order_id: "o1", quantity: 10, flexible: false, incentive_vnd: 0, profile_id: "p1", capacity: 45, due_date: "2026-12-08", wait_end_exclusive_at: null }];
  const input = { today: "2026-11-23", now: "2026-11-23T03:00:00Z", candidates };
  assert.deepEqual(recommend({ ...input, runs: [run("2026-11-10")] }).additions, []);
  assert.equal(recommend({ ...input, runs: [run("2026-11-24")] }).additions[0].finish_date, "2026-11-24");
});

test("MFG-10 S31/S46 parity: a ScheduledOpen run past its start neither hides Flexible on S31 nor is offered on S46", async () => {
  const { fitsOpenRun, recommend } = await import("../packages/domain/production/planning.ts");
  // Review case (30/11): open run of 10 garments, start 23/11, earliest member due 27/11; a new 10-garment order.
  const stale = { batch_id: "S", status: "ScheduledOpen", start: "2026-11-23", quantity: 10, min_due: "2026-11-27" };
  const today = "2026-11-30";
  assert.equal(fitsOpenRun(45, [stale], 10, today), false);
  const s46 = recommend({ today, now: "2026-11-30T03:00:00Z", runs: [{ batch_id: "S", profile_id: "p", kind: "BaseRun", status: "ScheduledOpen", start: stale.start, quantity: 10, members: [{ order_id: "m", due_date: "2026-11-27", flexible: false, incentive_vnd: 0 }] }],
    candidates: [{ order_id: "n", quantity: 10, flexible: false, incentive_vnd: 0, profile_id: "p", capacity: 45, due_date: "2026-12-07", wait_end_exclusive_at: null }] });
  assert.equal(s46.additions.length, 0);
  // The same run still counts on and before its start date, on both screens.
  assert.equal(fitsOpenRun(45, [stale], 10, "2026-11-23"), true);
  assert.equal(recommend({ today: "2026-11-23", now: "2026-11-23T03:00:00Z", runs: [{ batch_id: "S", profile_id: "p", kind: "BaseRun", status: "ScheduledOpen", start: stale.start, quantity: 10, members: [{ order_id: "m", due_date: "2026-11-27", flexible: false, incentive_vnd: 0 }] }],
    candidates: [{ order_id: "n", quantity: 10, flexible: false, incentive_vnd: 0, profile_id: "p", capacity: 45, due_date: "2026-12-07", wait_end_exclusive_at: null }] }).additions.length, 1);
});

test("MFG-10 review item 2: a booked individual plan takes capacity, so a new group cannot reuse those slots", async () => {
  const { recommend } = await import("../packages/domain/production/planning.ts");
  const cand = (id, quantity) => ({ order_id: id, quantity, flexible: true, incentive_vnd: 50000, profile_id: "p", capacity: 50, due_date: "2026-12-14", wait_end_exclusive_at: null });
  const input = { today: "2026-11-30", now: "2026-11-30T03:00:00Z", candidates: [cand("A", 200), cand("B", 200)] };
  // Without other bookings the 400 garments fit (8 working days from 1/12, finishing before 14/12).
  assert.equal(recommend({ ...input, runs: [] }).groups.length, 1);
  // An approved individual plan booked 500 garments on the same profile from 1/12: the group would now finish too late.
  const individual = { batch_id: "individual:x", profile_id: "p", kind: "BaseRun", status: "Individual", start: "2026-12-01", quantity: 500, members: [] };
  assert.equal(recommend({ ...input, runs: [individual] }).groups.length, 0);
  // It is never offered as a run to join.
  assert.equal(recommend({ ...input, runs: [individual] }).additions.length, 0);
});

test("MFG-10 review item 3: finishing days push the finished date past sewing and drive every due check", async () => {
  const { finishedDate, recommend, fitsOpenRun, planRisk } = await import("../packages/domain/production/planning.ts");
  assert.equal(finishedDate("2026-12-04", 0), "2026-12-04");
  assert.equal(finishedDate("2026-12-04", 2), "2026-12-08"); // Fri + 2 working days → Tue
  const cand = (id, f) => ({ order_id: id, quantity: 200, flexible: true, incentive_vnd: 50000, profile_id: "p", capacity: 50, due_date: "2026-12-10", wait_end_exclusive_at: null, finishing_workdays: f });
  const base = { today: "2026-11-30", now: "2026-11-30T03:00:00Z", runs: [] };
  // 400 garments sew 1/12–8/12; without finishing they meet 10/12, with 3 finishing days (→ 11/12) they do not.
  assert.equal(recommend({ ...base, candidates: [cand("A", 0), cand("B", 0)] }).groups.length, 1);
  assert.equal(recommend({ ...base, candidates: [cand("A", 3), cand("B", 3)] }).groups.length, 0);
  const open = { batch_id: "R", status: "ScheduledOpen", start: "2026-12-01", quantity: 100, min_due: "2026-12-04" };
  assert.equal(fitsOpenRun(50, [open], 50, "2026-11-30", 0), true);  // sewing ends 3/12
  assert.equal(fitsOpenRun(50, [open], 50, "2026-11-30", 2), false); // finished 7/12, after 4/12
  assert.equal(planRisk({ today: "2026-11-30", start: "2026-12-01", started: false, workdays: 3, dues: ["2026-12-04"], finishing: 0 }), null);
  assert.equal(planRisk({ today: "2026-11-30", start: "2026-12-01", started: false, workdays: 3, dues: ["2026-12-04"], finishing: 2 })?.reason, "FinishAfterDue");
});
