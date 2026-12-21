import {test} from "node:test";
import assert from "node:assert/strict";
import {sampleCostVnd,sampleFeeVnd,sampleTerms} from "../packages/domain/orders/model.ts";

test("sample is required from 50 garments for every buyer and costs 2 x the 10-49 price plus surcharges and delivery", () => {
  assert.equal(sampleFeeVnd(115000, 20000), 250000);
  assert.equal(sampleCostVnd(115000, 20000), 135000);
  const t = (quantity, buyerType, requested=false) => sampleTerms({quantity, buyerType, requested, garmentFeeVnd: 280000, revision: null});
  assert.deepEqual(t(50, "BusinessBuyer"), {choice: "Required", fee: 0});
  assert.deepEqual(t(49, "BusinessBuyer", true), {choice: "Requested", fee: 280000});
  assert.deepEqual(t(49, "Individual"), {choice: "Skipped", fee: 0});
  assert.deepEqual(t(49, "Individual", true), {choice: "Requested", fee: 280000});
  assert.deepEqual(t(50, "Individual"), {choice: "Required", fee: 0});
});

test("first sample revision is free and each later one adds one fee", () => {
  const r = (cycle, fee) => sampleTerms({quantity: 80, buyerType: "BusinessBuyer", requested: false, garmentFeeVnd: 280000, revision: {choice: "Required", fee, cycle}});
  assert.deepEqual(r(2, 0), {choice: "Required", fee: 0});
  assert.deepEqual(r(3, 0), {choice: "Required", fee: 280000});
});
