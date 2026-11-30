import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { staffProfile } from "../apps/staff/src/lib/staff-profile.ts";
import { customerProfile } from "../packages/auth/src/profile.ts";
import { tokenHash } from "../packages/auth/src/security.ts";

const require = createRequire(new URL("../packages/auth/package.json", import.meta.url));
const { Pool } = require("pg");
const origin = "https://staff.example.invalid";
Object.assign(process.env, {
  DATABASE_URL: "postgresql://weavelink_web:synthetic-only@db.example.invalid/postgres",
  STAFF_ORIGIN: origin,
  SUPABASE_URL: "https://auth-test.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_synthetic",
});
const userId = "00000000-0000-4000-8000-000000000007";
const authId = "00000000-0000-4000-8000-000000000008";
const sessionId = "00000000-0000-4000-8000-000000000009";
const token = "a".repeat(64);
const cookie = "__Host-weavelink_staff=" + token;
const profile = { user_id: userId, auth_user_id: authId, full_name: "Synthetic Staff",
  email: "old@example.invalid", pending_email: null, role: "Sales", version: "3" };
const current = "synthetic-old-password";
const next = "synthetic-new-password";

function request(body, { session = cookie, from = origin } = {}) {
  return new Request(origin + "/api/auth/profile", {
    method: body ? "POST" : "GET",
    headers: { Cookie: session, Origin: from, "Content-Type": "application/json" },
    body: body && JSON.stringify({ expected_version: "3", ...body }),
  });
}

function setup(t, { active = true, duplicate = false, providerStatus = 200 } = {}) {
  const queries = [], provider = [];
  t.mock.method(Pool.prototype, "connect", async () => ({
    async query(sql, values = []) {
      queries.push({ sql, values });
      if (sql.includes("select s.session_id")) return { rows: active ? [{ session_id: sessionId }] : [] };
      if (sql.includes("resolve_session")) return { rows: active ? [profile] : [] };
      if (sql.includes("where email=$1")) return { rows: duplicate ? [{}] : [] };
      return { rows: [] };
    },
    release() {},
  }));
  t.mock.method(globalThis, "fetch", async (input, init) => {
    const url = new URL(input);
    const data = JSON.parse(init.body);
    provider.push({ url, data, method: init.method });
    if (url.pathname.endsWith("/token")) {
      return data.password === current ? Response.json({
        access_token: "synthetic-supabase-access", user: { id: authId, email: profile.email },
      }) : Response.json({}, { status: 400 });
    }
    if (url.pathname.endsWith("/user")) return new Response(null, { status: providerStatus });
    if (url.pathname.endsWith("/logout")) return new Response(null, { status: 204 });
    throw new Error("Unexpected Auth request");
  });
  return { queries, provider };
}

test("S11 returns only the current Staff profile and limits writes to allowlisted fields and current versions", async t => {
  const { queries, provider } = setup(t);
  assert.equal((await staffProfile(request(null, { session: "" }))).status, 401);
  const result = await (await staffProfile(request())).json();
  assert.deepEqual(result, { full_name: profile.full_name, email: profile.email, pending_email: null, role: "Sales", version: "3" });
  assert.equal((await staffProfile(request({ action: "name", full_name: "New", role: "SystemAdmin" }))).status, 422);
  assert.equal((await staffProfile(request({ action: "name", full_name: "New", expected_version: "2" }))).status, 409);
  assert.equal((await staffProfile(request({ action: "name", full_name: "New" }, { from: "https://other.example.invalid" }))).status, 403);
  assert.equal((await staffProfile(request({ action: "name", full_name: "  New Staff Name  " }))).status, 200);
  assert.deepEqual(queries.filter(q => q.sql.includes("set full_name")).map(q => q.values), [[userId, "New Staff Name"]]);
  assert.deepEqual(queries.find(q => q.sql.includes("resolve_session")).values, [tokenHash(token)]);
  assert.equal(provider.length, 0);
});

test("S11 reauthenticates and stages a new email without replacing the current email", async t => {
  const { queries, provider } = setup(t);
  const response = await staffProfile(request({ action: "email", email: " NEW@example.invalid ", current_password: current }));
  assert.equal(response.status, 202);
  assert.deepEqual(queries.find(q => q.sql.includes("set pending_email")).values, [userId, "new@example.invalid", sessionId]);
  assert.ok(!queries.some(q => q.sql.includes("set email=")));
  assert.equal(provider[1].url.searchParams.get("redirect_to"), origin + "/profile");
  assert.deepEqual(provider[1].data, { email: "new@example.invalid" });
});

test("S12 rejects a wrong current password and revokes only the other sessions after reauthentication", async t => {
  const { queries, provider } = setup(t);
  const body = { action: "password", current_password: "wrong", password: next, confirmation: next };
  assert.equal((await staffProfile(request(body))).status, 403);
  assert.ok(!queries.some(q => q.sql.includes("set revoked_at")));
  assert.equal((await staffProfile(request({ ...body, current_password: current }))).status, 200);
  const revoked = queries.find(q => q.sql.includes("set revoked_at"));
  assert.match(revoked.sql, /session_id<>\$2/);
  assert.deepEqual(revoked.values, [userId, sessionId]);
  assert.deepEqual(provider.find(p => p.method === "PUT").data, { password: next });
});

test("A provider failure rolls back application session revocation", async t => {
  const { queries } = setup(t, { providerStatus: 422 });
  assert.equal((await staffProfile(request({ action: "password", current_password: current, password: next, confirmation: next }))).status, 422);
  assert.ok(queries.some(q => q.sql === "rollback"));
  assert.ok(!queries.some(q => q.sql === "commit"));
});

test("S11 Customer profile uses the Customer session and keeps email change off", async t => {
  process.env.STOREFRONT_ORIGIN = "https://store.example.invalid";
  const { queries } = setup(t);
  const store = (body) => new Request("https://store.example.invalid/api/auth/profile", {
    method: body ? "POST" : "GET",
    headers: { Cookie: "__Host-weavelink_customer=" + token, Origin: "https://store.example.invalid", "Content-Type": "application/json" },
    body: body && JSON.stringify({ expected_version: "3", ...body }),
  });
  assert.equal((await customerProfile(store())).status, 200);
  assert.ok(queries.some(q => q.sql.includes("resolve_session($1, 'Customer')") && !q.sql.includes("staff_accounts")));
  assert.equal((await customerProfile(store({ action: "email", email: "new@example.invalid", current_password: current }))).status, 422);
  assert.equal((await customerProfile(store({ action: "name", full_name: "Synthetic Customer" }))).status, 200);
});
