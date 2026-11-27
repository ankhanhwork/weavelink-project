import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { login, session, logout } from "../packages/auth/src/http.ts";
import { tokenHash } from "../packages/auth/src/security.ts";

const require = createRequire(new URL("../packages/auth/package.json", import.meta.url));
const { Pool } = require("pg");
process.env.DATABASE_URL = "postgresql://weavelink_web:synthetic-only@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN = "https://storefront.example.invalid";
process.env.STAFF_ORIGIN = "https://staff.example.invalid";
process.env.SUPABASE_URL = "https://auth-test.supabase.co";
process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_synthetic";
process.env.SUPABASE_AUTH_SECRET_KEY = "sb_secret_synthetic";

const request = (path, portal = "Customer", body, cookie) => new Request(
  `${portal === "Customer" ? process.env.STOREFRONT_ORIGIN : process.env.STAFF_ORIGIN}/api/auth/${path}`,
  { method: path === "session" ? "GET" : "POST",
    headers: { Origin: portal === "Customer" ? process.env.STOREFRONT_ORIGIN : process.env.STAFF_ORIGIN,
      "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body) });

function database(t, state) {
  const calls = [];
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("reserve_login_attempt")) return { rows: [{ allowed: state.allowed !== false, started_at: new Date(0) }] };
      if (sql.includes("from app_private.users")) return { rows: state.user ? [state.user] : [] };
      if (sql.includes("from app_private.staff_accounts")) return { rows: state.role ? [{ role: state.role }] : [] };
      if (sql.includes("update app_private.users set verified_at")) state.user.verified_at = new Date();
      if (sql.includes("issue_session")) {
        if (state.failIssue) throw new Error("synthetic private database error");
        state.hash = values[1];
      }
      if (sql.includes("resolve_session")) return { rows: state.hash === values[0] ? [{ user_id: state.user.user_id, capability: state.role ?? "Customer" }] : [] };
      if (sql.includes("revoke_session")) state.hash = null;
      return { rows: [] };
    },
    release() {},
  };
  t.mock.method(Pool.prototype, "connect", async function () {
    assert.equal(this.options.ssl.rejectUnauthorized, true);
    assert.match(this.options.ssl.ca, /-----BEGIN CERTIFICATE-----/);
    return client;
  });
  return calls;
}

const authId = "00000000-0000-4000-8000-000000000009";
function mockAuth(t, { rejectAll = false, confirmed = null, notConfirmed = false } = {}) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url: String(url), method: init.method });
    if (String(url).includes("/token?grant_type=password")) {
      if (rejectAll || JSON.parse(init.body).password !== password) return new Response("{}", { status: 400 });
      if (notConfirmed) return Response.json({ code: 400, error_code: "email_not_confirmed", msg: "Email not confirmed" }, { status: 400 });
      return Response.json({ access_token: "synthetic-access-token", user: { id: authId, email: "synthetic@example.invalid", email_confirmed_at: confirmed } });
    }
    if (String(url).includes("/logout?scope=local")) return new Response(null, { status: 204 });
    throw new Error(`Unexpected Supabase Auth request: ${url}`);
  });
  return calls;
}

const password = "synthetic password";
const user = async () => ({ user_id: "00000000-0000-4000-8000-000000000001", auth_user_id: authId,
  email: "synthetic@example.invalid", full_name: "Synthetic User", active: true, closed_at: null, verified_at: new Date(), customer_capability: true });

test("US-2/US-5: HTTP sign-in, session and idempotent logout contract (mocked DB transport)", async t => {
  const state = { user: await user() };
  const calls = database(t, state);
  const authCalls = mockAuth(t);
  const response = await login(request("login", "Customer", {
    email: "  SYNTHETIC@example.invalid  ", password, role: "SystemAdmin", return_to: "https://evil.invalid",
  }), "Customer");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).return_to, "/catalog");
  const cookie = response.headers.get("set-cookie");
  const raw = cookie.split(";")[0].split("=")[1];
  assert.match(raw, /^[a-f0-9]{64}$/);
  assert.equal(state.hash, tokenHash(raw));
  assert.notEqual(state.hash, raw);
  assert.deepEqual(calls.find(call => call.sql.includes("from app_private.users")).values, [authId, "synthetic@example.invalid", new Date(0)]);
  assert.equal(calls.find(call => call.sql.includes("issue_session")).values[2], "Customer");
  assert.ok(calls.some(call => call.sql === "commit"));
  assert.deepEqual(authCalls.map(call => call.url.split("/auth/v1/")[1]), ["token?grant_type=password", "logout?scope=local"]);
  const identity = await session(request("session", "Customer", undefined, cookie), "Customer");
  assert.deepEqual(await identity.json(), { user_id: state.user.user_id, capability: "Customer" });
  assert.equal((await session(request("session", "Staff", undefined, cookie), "Staff")).status, 401);
  for (let i = 0; i < 2; i++) assert.equal((await logout(request("logout", "Customer", undefined, cookie), "Customer")).status, 200);
  assert.equal((await session(request("session", "Customer", undefined, cookie), "Customer")).status, 401);
});

test("A Customer confirmed in Supabase by code is activated at sign-in; unconfirmed stays blocked", async t => {
  const state = { user: { ...(await user()), verified_at: null } };
  database(t, state);
  const authCalls = mockAuth(t, { confirmed: new Date().toISOString() });
  assert.equal((await login(request("login", "Customer", { email: state.user.email, password }), "Customer")).status, 200);
  assert.ok(state.user.verified_at);
  assert.equal(authCalls.filter(call => call.url.includes("/logout?scope=local")).length, 1);
});

test("QA #2: only an unverified Customer with the right password gets EMAIL_NOT_VERIFIED; a wrong password stays generic", async t => {
  const state = { user: { ...(await user()), verified_at: null } };
  const calls = database(t, state);
  mockAuth(t);
  const unverified = await login(request("login", "Customer", { email: state.user.email, password }), "Customer");
  assert.equal(unverified.status, 403);
  assert.equal((await unverified.json()).error.code, "EMAIL_NOT_VERIFIED");
  const wrong = await login(request("login", "Customer", { email: state.user.email, password: "wrong password!!" }), "Customer");
  assert.equal(wrong.status, 401);
  assert.equal((await wrong.json()).error.code, "AUTHENTICATION_FAILED");
  assert.equal(calls.filter(call => call.sql.includes("issue_session")).length, 0);
});

test("QA #2: Supabase email_not_confirmed maps to EMAIL_NOT_VERIFIED on the Customer portal only", async t => {
  database(t, { user: await user() });
  mockAuth(t, { notConfirmed: true });
  const customer = await login(request("login", "Customer", { email: "synthetic@example.invalid", password }), "Customer");
  assert.equal((await customer.json()).error.code, "EMAIL_NOT_VERIFIED");
  assert.equal((await login(request("login", "Staff", { email: "synthetic@example.invalid", password }), "Staff")).status, 503);
});

test("An account without a linked Supabase identity cannot sign in", async t => {
  const state = { user: null };
  const calls = database(t, state);
  const authCalls = mockAuth(t);
  assert.equal((await login(request("login", "Customer", { email: "synthetic@example.invalid", password }), "Customer")).status, 401);
  assert.equal(calls.filter(call => call.sql.includes("issue_session")).length, 0);
  assert.ok(authCalls.some(call => call.url.includes("/logout?scope=local")), "the unused Supabase session is closed");
});

// Owner decision 2026-11-23: an unverified account with the right password now gets EMAIL_NOT_VERIFIED (tested above); the others stay generic.
test("US-2: unknown and wrong-password accounts share the same generic failure", async t => {
  const state = { user: await user() };
  const calls = database(t, state);
  mockAuth(t);
  const messages = [];
  for (const mode of ["unknown", "wrong-password"]) {
    const original = state.user;
    if (mode === "unknown") state.user = null;
    const response = await login(request("login", "Customer", { email: "synthetic@example.invalid", password: mode === "wrong-password" ? "another synthetic password" : password }), "Customer");
    assert.equal(response.status, 401);
    const body = await response.json();
    messages.push([body.error.code, body.error.message]);
    assert.equal(response.headers.get("set-cookie"), null);
    state.user = original;
  }
  assert.deepEqual(messages[0], messages[1]);
  assert.equal(calls.filter(call => call.sql.includes("issue_session")).length, 0);
});

test("US-2: rate-limit denial creates no session; Staff requires an active staff record", async t => {
  const state = { user: await user(), allowed: false };
  const calls = database(t, state);
  const authCalls = mockAuth(t);
  assert.equal((await login(request("login", "Customer", { email: "synthetic@example.invalid", password }), "Customer")).status, 429);
  state.allowed = true;
  assert.equal((await login(request("login", "Staff", { email: "synthetic@example.invalid", password }), "Staff")).status, 401);
  assert.equal(calls.filter(call => call.sql.includes("issue_session")).length, 0);
  state.role = "SystemAdmin";
  const response = await login(request("login", "Staff", { email: "synthetic@example.invalid", password }), "Staff");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).return_to, "/system/staff");
  assert.equal(authCalls.filter(call => call.url.includes("/token?")).length, 2);
});

test("A failed database commit path cannot issue a cookie or leak the underlying error", async t => {
  const state = { user: await user(), failIssue: true };
  const calls = database(t, state);
  mockAuth(t);
  const response = await login(request("login", "Customer", { email: "synthetic@example.invalid", password }), "Customer");
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("set-cookie"), null);
  assert.doesNotMatch(await response.text(), /synthetic private database error|synthetic password/);
  assert.ok(calls.some(call => call.sql === "rollback"));
});

test("Staff lands in the workspace for its role and can resume opening a notification", async t => {
  const state = { user: await user(), role: "Sales" };
  database(t, state);
  mockAuth(t);
  const submit = async return_to => (await login(request("login", "Staff", {
    email: "synthetic@example.invalid", password, return_to,
  }), "Staff")).json();
  assert.equal((await submit()).return_to, "/consultant/pipeline");
  state.role = "SalesAdmin";
  assert.equal((await submit()).return_to, "/admin/pipeline");
  const target = "/api/notifications/00000000-0000-4000-8000-000000000008/open";
  assert.equal((await submit(target)).return_to, target);
  assert.notEqual((await submit(target + "?next=https://evil.invalid")).return_to, target);
  state.role = "SystemAdmin";
  assert.equal((await submit("/system/customers")).return_to, "/system/customers");
  assert.equal((await submit("/system/staff/new")).return_to, "/system/staff/new");
});
