import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, verifyPassword, tokenHash, sessionCookie, readSessionToken, safeReturnTo, sameOrigin } from "../packages/auth/src/security.ts";

test("MFG-01 BR-003: salted password hashes preserve spaces and reject noncompliant input", async () => {
  const password = "  synthetic password  ";
  const first = await hashPassword(password);
  assert.notEqual(first, await hashPassword(password));
  assert.ok(await verifyPassword(password, first));
  assert.equal(await verifyPassword(password.trim(), first), false);
  assert.equal(await verifyPassword(password, "synthetic-hash"), false);
  await assert.rejects(hashPassword("short"));
  await assert.rejects(hashPassword("a".repeat(129)));
});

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
