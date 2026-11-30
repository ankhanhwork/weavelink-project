import assert from "node:assert/strict";
import { test } from "node:test";
import { tokenHash, sessionCookie, readSessionToken, safeReturnTo, sameOrigin } from "../packages/auth/src/security.ts";

test("BR-004/005: opaque token hashing and host-only secure cookies", () => {
  const token = "a".repeat(64);
  assert.notEqual(tokenHash(token), token);
  assert.match(tokenHash(token), /^[a-f0-9]{64}$/);
  for (const portal of ["Customer", "Staff"]) {
    const cookie = sessionCookie(portal, token);
    assert.match(cookie, /; Path=\//);
    assert.match(cookie, /; HttpOnly/);
    assert.match(cookie, /; Secure/);
    assert.match(cookie, /; SameSite=Lax/);
    assert.doesNotMatch(cookie, /Domain=/i);
    assert.equal(readSessionToken(cookie, portal), token);
    assert.equal(readSessionToken(`${cookie}; ${cookie}`, portal), null);
  }
  assert.equal(readSessionToken(sessionCookie("Customer", token), "Staff"), null);
  assert.match(sessionCookie("Customer", ""), /Max-Age=0/);
});

test("US-2: redirects are allowlisted within the portal", () => {
  for (const value of ["https://evil.invalid", "//evil.invalid", "/\\evil.invalid", "/catalog/../admin/orders", "/catalog?next=//evil.invalid"]) {
    assert.equal(safeReturnTo(value, "Customer"), "/catalog");
  }
  assert.equal(safeReturnTo("/orders", "Customer"), "/orders");
  assert.equal(safeReturnTo("/admin/orders", "Customer"), "/catalog");
  assert.equal(safeReturnTo("/catalog", "Staff"), "/admin/orders");
  assert.equal(safeReturnTo("/admin/products", "Staff"), "/admin/products");
});

test("S05 #5: order screens return to the exact order page after sign-in", () => {
  const id = "3f1c2b7e-1234-4abc-9def-1234567890ab";
  for (const value of [`/orders/${id}`, `/orders/${id}/payment?purpose=DEPOSIT`, `/orders/new?design_id=${id}`, `/orders/new?design_id=${id}&order_id=${id}`,
    `/orders/summary?quote_id=${id}`, `/orders/merge?design_id=&quote_id=${id}`, `/orders/merge?design_id=${id}&quote_id=${id}`]) {
    assert.equal(safeReturnTo(value, "Customer"), value);
  }
  for (const value of [`/orders/${id}/payment?purpose=REFUND`, `/orders/summary?quote_id=${id}&quote_id=${id}`, `/orders/summary?quote_id=${id}&next=//evil.invalid`,
    `/orders/new?design_id=x`, `/orders/${id}#x`, `/orders/../admin`, `/orders/${id}/../../catalog`]) {
    assert.equal(safeReturnTo(value, "Customer"), "/catalog", value);
  }
  assert.equal(safeReturnTo(`/orders/${id}`, "Staff"), "/admin/orders");
});

test("BR-004: CSRF validation requires the exact configured origin", () => {
  const origin = "https://storefront.example.invalid";
  assert.ok(sameOrigin(origin, origin));
  for (const value of [null, "null", "https://evil.invalid", `${origin}.evil.invalid`, "http://storefront.example.invalid"]) {
    assert.equal(sameOrigin(value, origin), false);
  }
});
test("MFG-04 comparison return preserves bounded discovery context without open redirects",()=>{
 const id="00000000-0000-4000-8000-000000000001";
 const route=`/catalog?q=polo&color=Black#compare=${id}`;
 assert.equal(safeReturnTo(route,"Customer"),route);
 assert.equal(safeReturnTo(`/products/${id}#compare=${id}`,"Customer"),`/products/${id}#compare=${id}`);
 for(const bad of ["//evil.invalid/catalog","/catalog?redirect=https://evil.invalid","/catalog#compare=bad","/catalog?color=x&color=y","/catalog\\evil.invalid"])assert.equal(safeReturnTo(bad,"Customer"),"/catalog");
});

test("Staff plan 1.6: an expired Staff session returns to the same pipeline lead or design workspace only", async () => {
  const { safeReturnTo } = await import("../packages/auth/src/security.ts");
  const lead = "95467521-8cc4-4050-b8d1-3247817c75a5", design = "e05f99ba-0000-4000-8000-000000000001";
  const ok = [
    `/admin/pipeline?model=b2b&view=board&lead=${lead}`,
    `/consultant/pipeline?lead=${lead}`,
    `/consultant/design-workspace/${design}?return=${encodeURIComponent(`/admin/pipeline?lead=${lead}`)}`,
    `/consultant/design-workspace/new?lead=${lead}&request_id=${design}`,
  ];
  for (const v of ok) assert.equal(safeReturnTo(v, "Staff"), v);
  for (const v of [`/admin/pipeline?lead=x`, `/admin/pipeline?model=b2b&model=b2c`, `/admin/pipeline?next=https://evil.example`, `/consultant/design-workspace/${design}?return=https://evil.example`,
    `/consultant/design-workspace/${design}?return=${encodeURIComponent("//evil.example/admin/pipeline")}`, `//evil.example/admin/pipeline`])
    assert.notEqual(safeReturnTo(v, "Staff"), v, v);
});
