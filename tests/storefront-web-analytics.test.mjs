import assert from "node:assert/strict";
import {test} from "node:test";
import {filterStorefrontAnalyticsEvent} from "../apps/storefront/src/lib/web-analytics.ts";

test("Storefront analytics sends only public page views without query strings or fragments", () => {
  const origin = "https://store.example.invalid";
  const id = "00000000-0000-4000-8000-000000000001";
  const pageview = path => filterStorefrontAnalyticsEvent({type: "pageview", url: origin + path});
  for (const path of ["/", "/about", "/catalog", "/contact", `/products/${id}`]) {
    assert.equal(pageview(`${path}?search=synthetic#details`).url, origin + path);
  }
  for (const path of ["/auth/callback#access_token=synthetic", "/reset-password?code=synthetic", `/orders/${id}`, `/designs/${id}`, "/products/unknown"]) {
    assert.equal(pageview(path), null);
  }
  assert.equal(filterStorefrontAnalyticsEvent({type: "event", url: origin + "/catalog"}), null);
});
