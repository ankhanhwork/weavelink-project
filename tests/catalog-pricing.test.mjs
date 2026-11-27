import test from "node:test";
import assert from "node:assert/strict";
import {priceSummary,tierFor} from "../packages/domain/catalog/pricing.ts";

const shirt=[{from:1,to:49,unit_price_vnd:220000},{from:50,to:99,unit_price_vnd:170000},{from:100,to:299,unit_price_vnd:150000},{from:300,to:499,unit_price_vnd:130000}];

test("From is the MOQ tier plus the cheapest material; best is the cheapest reachable tier", () => {
  assert.deepEqual(priceSummary(shirt,[60000,30000,0],30),{from:220000,from_qty:30,from_tier:220000,best:130000,best_qty:300,best_tier:130000,material:0});
  assert.equal(priceSummary(shirt,[50000],30).from,270000);
});

test("Tiers below the MOQ are ignored and best never starts below the MOQ", () => {
  const s=priceSummary([{from:1,to:9,unit_price_vnd:10},{from:10,to:null,unit_price_vnd:20}],[],50);
  assert.equal(s.from,20);assert.equal(s.best_qty,50);
  assert.equal(priceSummary([],[0],30),null);
  assert.equal(tierFor(shirt,300).unit_price_vnd,130000);
});
