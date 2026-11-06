import assert from "node:assert/strict";

process.loadEnvFile(new URL("../.env", import.meta.url));

// Explicit local check: credentials and cookies must never be sent to arbitrary hosts.
const portals = [
  { origin: process.env.STOREFRONT_ORIGIN, email: "demo.user07@example.invalid",
    password: process.env.DEMO_CUSTOMER_PASSWORD, capability: "Customer", otherCookie: "staff" },
  { origin: process.env.STAFF_ORIGIN, email: "demo.user01@example.invalid",
    password: process.env.DEMO_STAFF_PASSWORD, capability: "SalesAdmin", otherCookie: "customer" },
];
for (const portal of portals) {
  const url = new URL(portal.origin);
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname), "Live check requires local app origins");
  assert.equal(url.origin, portal.origin);
  assert.ok(portal.password, "Synthetic demo password is missing from .env");
}

for (const portal of portals) {
  let cookie;
  const send = (path, body, value = cookie) => fetch(`${portal.origin}/api/auth/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Origin: portal.origin, "Content-Type": "application/json", ...(value ? { Cookie: value } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  try {
    const signedIn = await send("login", { email: portal.email, password: portal.password });
    assert.equal(signedIn.status, 200, `${portal.capability} sign-in failed`);
    const header = signedIn.headers.get("set-cookie");
    cookie = header?.split(";")[0];
    assert.match(header, /HttpOnly; Secure; SameSite=Lax/);
    const active = await send("session");
    assert.equal(active.status, 200);
    assert.equal((await active.json()).capability, portal.capability);
    const crossed = cookie.replace(/^__Host-weavelink_\w+=/, `__Host-weavelink_${portal.otherCookie}=`);
    const other = portals.find(candidate => candidate !== portal);
    const forbidden = await fetch(`${other.origin}/api/auth/session`, {
      headers: { Cookie: crossed }, signal: AbortSignal.timeout(15_000),
    });
    assert.equal(forbidden.status, 401, "Session crossed portal boundary");
    assert.equal((await send("logout", {})).status, 200);
    assert.equal((await send("session")).status, 401, "Revoked token still works");
    assert.equal((await send("logout", {})).status, 200);
    console.log(`PASS ${portal.capability}: real login, session, portal isolation, revocation and repeated logout`);
  } finally {
    if (cookie) assert.equal((await send("logout", {})).status, 200, "Session cleanup failed");
  }
}
