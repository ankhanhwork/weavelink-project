import {test} from "node:test";
import assert from "node:assert/strict";
import {sampleTerms} from "../packages/domain/orders/model.ts";

test("Sample is required and free from 50 garments, optional and paid below", () => {
  assert.deepEqual(sampleTerms({quantity: 50, requested: false, garmentFeeVnd: 130000, revision: null}), {choice: "Required", fee: 0});
  assert.deepEqual(sampleTerms({quantity: 49, requested: true, garmentFeeVnd: 130000, revision: null}), {choice: "Requested", fee: 130000});
  assert.deepEqual(sampleTerms({quantity: 10, requested: false, garmentFeeVnd: 130000, revision: null}), {choice: "Skipped", fee: 0});
});
test("First sample revision is free; each later revision adds one garment fee", () => {
  assert.deepEqual(sampleTerms({quantity: 80, requested: false, garmentFeeVnd: 130000, revision: {choice: "Required", fee: 0, cycle: 2}}), {choice: "Required", fee: 0});
  assert.deepEqual(sampleTerms({quantity: 80, requested: false, garmentFeeVnd: 130000, revision: {choice: "Required", fee: 0, cycle: 3}}), {choice: "Required", fee: 130000});
  assert.deepEqual(sampleTerms({quantity: 20, requested: true, garmentFeeVnd: 130000, revision: {choice: "Requested", fee: 260000, cycle: 4}}), {choice: "Requested", fee: 390000});
});
