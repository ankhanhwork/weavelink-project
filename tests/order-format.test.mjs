import test from "node:test";
import assert from "node:assert/strict";
import { buyerLabel, sizesLabel } from "../apps/storefront/src/lib/order-format.ts";

test("order screens show plain labels instead of enum names and JSON", () => {
  assert.equal(buyerLabel("BusinessBuyer"), "Business Buyer");
  assert.equal(buyerLabel("ResellerShop"), "Reseller Shop");
  assert.equal(buyerLabel("Other"), "Other");
  assert.equal(sizesLabel({ S: 6, M: 0, L: 4, XL: 0 }), "S: 6 · L: 4");
  assert.equal(sizesLabel({}), "");
});
