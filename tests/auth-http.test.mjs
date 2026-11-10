import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { login, session, logout } from "../packages/auth/src/http.ts";
import { hashPassword, tokenHash } from "../packages/auth/src/security.ts";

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
      if (sql.includes("reserve_login_attempt")) return { rows: [{ allowed: state.allowed !== false }] };
      if (sql.includes("from app_private.users")) return { rows: state.user ? [state.user] : [] };
      if (sql.includes("from app_private.staff_accounts")) return { rows: state.role ? [{ role: state.role }] : [] };
      if (sql.includes("update app_private.users set auth_user_id")) { state.user.auth_user_id = values[0]; state.user.password_hash = null; }
      if (sql.includes("update app_private.users set password_hash=null")) state.user.password_hash = null;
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
function mockAuth(t, { mapped = false, rejectAll = false } = {}) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url: String(url), method: init.method });
    if (String(url).includes("/token?grant_type=password")) {
      if (rejectAll) return new Response("{}", { status: 400 });
      if (!mapped && calls.filter(call => call.url.includes("/token?")).length === 1) return new Response("{}", { status: 400 });
      return Response.json({ access_token: "synthetic-access-token", user: { id: authId, email: "synthetic@example.invalid" } });
    }
    if (String(url).endsWith("/admin/users")) return Response.json({ id: authId, email: "synthetic@example.invalid" }, { status: 201 });
    if (String(url).endsWith(`/admin/users/${authId}`) && init.method === "PUT") return Response.json({ id: authId, email: "synthetic@example.invalid" });
    if (String(url).includes("/logout?scope=local")) return new Response(null, { status: 204 });
    throw new Error(`Unexpected Supabase Auth request: ${url}`);
  });
  return calls;
}

const password = "synthetic password";
const user = async (mapped = false) => ({ user_id: "00000000-0000-4000-8000-000000000001", auth_user_id: mapped ? authId : null,
  password_hash: mapped ? null : await hashPassword(password), email: "synthetic@example.invalid", full_name: "Synthetic User",
  active: true, closed_at: null, verified_at: new Date(), customer_capability: true });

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
  assert.equal(calls.find(call => call.sql.includes("from app_private.users")).values[0], "synthetic@example.invalid");
  assert.equal(calls.find(call => call.sql.includes("issue_session")).values[2], "Customer");
  assert.ok(calls.some(call => call.sql === "commit"));
  assert.equal(state.user.auth_user_id, authId);
  assert.equal(state.user.password_hash, null);
  assert.deepEqual(authCalls.map(call => call.url.split("/auth/v1/")[1]), [
    "token?grant_type=password", "admin/users", "token?grant_type=password", "logout?scope=local",
  ]);
  const identity = await session(request("session", "Customer", undefined, cookie), "Customer");
  assert.deepEqual(await identity.json(), { user_id: state.user.user_id, capability: "Customer" });
  assert.equal((await session(request("session", "Staff", undefined, cookie), "Staff")).status, 401);
  for (let i = 0; i < 2; i++) assert.equal((await logout(request("logout", "Customer", undefined, cookie), "Customer")).status, 200);
  assert.equal((await session(request("session", "Customer", undefined, cookie), "Customer")).status, 401);
});

test("Supabase-linked identity signs in without a duplicate legacy password hash", async t => {
  const state = { user: await user(true) };
  database(t, state);
  const authCalls = mockAuth(t, { mapped: true });
  const response = await login(request("login", "Customer", { email: state.user.email, password }), "Customer");
  assert.equal(response.status, 200);
  assert.equal(state.user.password_hash, null);
  assert.equal(authCalls.filter(call => call.url.endsWith("/admin/users")).length, 0);
  assert.equal(authCalls.filter(call => call.url.includes("/logout?scope=local")).length, 1);
});

test("A recovery-provisioned legacy identity migrates its password on first successful sign-in", async t => {
  const state = { user: await user(true) };
  state.user.password_hash = await hashPassword(password);
  database(t, state);
  const authCalls = mockAuth(t, { mapped: false });
  const response = await login(request("login", "Customer", { email: state.user.email, password }), "Customer");
  assert.equal(response.status, 200);
  assert.equal(state.user.password_hash, null);
  assert.ok(authCalls.some(call => call.url.endsWith(`/admin/users/${authId}`) && call.method === "PUT"));
  assert.equal(authCalls.filter(call => call.url.endsWith("/admin/users")).length, 0);
});

test("US-2: unknown, wrong-password and unverified accounts share the same generic failure", async t => {
  const state = { user: await user() };
  const calls = database(t, state);
  mockAuth(t, { rejectAll: true });
  const messages = [];
  for (const mode of ["unknown", "wrong-password", "unverified"]) {
    const original = state.user;
    if (mode === "unknown") state.user = null;
    else if (mode === "unverified") state.user = { ...state.user, verified_at: null };
    const response = await login(request("login", "Customer", { email: "synthetic@example.invalid", password: mode === "wrong-password" ? "another synthetic password" : password }), "Customer");
    assert.equal(response.status, 401);
    const body = await response.json();
    messages.push([body.error.code, body.error.message]);
    assert.equal(response.headers.get("set-cookie"), null);
    state.user = original;
  }
  assert.deepEqual(messages[0], messages[1]);
  assert.deepEqual(messages[1], messages[2]);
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
  assert.equal((await response.json()).return_to, `${process.env.STOREFRONT_ORIGIN}/`);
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
