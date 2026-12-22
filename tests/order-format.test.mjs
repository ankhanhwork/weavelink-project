import test from "node:test";
import assert from "node:assert/strict";
import { buyerLabel, sizesLabel } from "../apps/storefront/src/lib/order-format.ts";

test("order screens show plain labels instead of enum names and JSON", () => {
  assert.equal(buyerLabel("BusinessBuyer"), "Business Buyer");
  assert.equal(buyerLabel("ResellerShop"), "Reseller Shop");
  assert.equal(buyerLabel("Other"), "Other");
  assert.equal(sizesLabel({ S: 6, M: 0, L: 4, XL: 0 }), "S: 6 · L: 4");
  assert.equal(sizesLabel({}), "");
  // The database returns JSON keys as L, M, S, XL.
  assert.equal(sizesLabel({ L: 2, M: 3, S: 4, XL: 1 }), "S: 4 · M: 3 · L: 2 · XL: 1");
  assert.equal(sizesLabel({ "Free size": 12 }), "Free size: 12");
});
