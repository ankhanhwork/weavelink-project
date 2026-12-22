import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { test } from "node:test";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const next = require.resolve("next/dist/bin/next");

for (const app of [
  { directory: "storefront", title: "Storefront", absent: /WEAVELINK · DONY STAFF/, route: "/design-requests" },
  { directory: "staff", title: "Staff CRM", absent: /WEAVELINK · STOREFRONT/, route: "/admin/orders", redirectTo: "/staff/login?return_to=%2Fadmin%2Forders" },
]) {
  test(`${app.directory}: production page, isolated shell and unreleased route`, { timeout: 30_000 }, async (t) => {
    const listener = createServer();
    listener.listen(0, "127.0.0.1");
    await once(listener, "listening");
    const port = listener.address().port;
    await new Promise(resolve => listener.close(resolve));
    const configuredOrigin = `http://127.0.0.1:${port}`;
    const server = spawn(process.execPath, [next, "start", "--hostname", "127.0.0.1", "--port", String(port)], {
      cwd: fileURLToPath(new URL(`../apps/${app.directory}/`, import.meta.url)),
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", DATABASE_URL: "",
        STOREFRONT_ORIGIN: configuredOrigin, STAFF_ORIGIN: configuredOrigin },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const exited = once(server, "exit");
    t.after(async () => {
      if (server.exitCode === null && server.signalCode === null) server.kill();
      await exited;
    });

    let output = "";
    const ready = new Promise((resolve, reject) => {
      const read = (chunk) => {
        output += chunk.toString();
        const address = output.match(/http:\/\/127\.0\.0\.1:(\d+)/);
        if (address && /Ready in/.test(output)) resolve(address[0]);
      };
      server.stdout.on("data", read);
      server.stderr.on("data", read);
      server.once("error", reject);
      server.once("exit", (code) => reject(new Error(`Next.js exited (${code}): ${output}`)));
    });

    const origin = await ready;
    const response = await fetch(origin, { signal: AbortSignal.timeout(10_000) });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/html/);
    const html = await response.text();
    assert.ok(html.includes(`<title>WeaveLink | ${app.title}</title>`));
    assert.match(html, /<main(?:\s[^>]*)?>/);
    assert.doesNotMatch(html, app.absent);
    const legacyRoute = await fetch(`${origin}${app.route}`, { redirect: "manual", signal: AbortSignal.timeout(10_000) });
    assert.equal(legacyRoute.status, app.redirectTo ? 307 : 404);
    if (app.redirectTo) assert.equal(legacyRoute.headers.get("location"), app.redirectTo);
    if (app.directory === "storefront") {
      const catalog = await fetch(`${origin}/catalog`);
      assert.equal(catalog.status, 200);
      assert.match(await catalog.text(), /Product Catalog/);
      assert.equal((await fetch(`${origin}/api/catalog`)).status, 503);
      assert.equal((await fetch(`${origin}/api/catalog/not-a-uuid`)).status, 404);
      const signup = await fetch(`${origin}/sign-up`);
      assert.equal(signup.status,200);
      assert.match(await signup.text(),/Sign Up/);
      assert.equal((await fetch(`${origin}/verify-email`)).status,200);
      const designEntry=await fetch(`${origin}/designs/new?product_id=f5000000-0000-4000-8000-000000000002`,{redirect:"manual"});
      assert.equal(designEntry.status,307);
      assert.match(designEntry.headers.get("location"),/^\/login\?return_to=/);
      assert.equal((await fetch(`${origin}/designs`,{redirect:"manual"})).status,307);
      assert.equal((await fetch(`${origin}/api/designs`)).status,401);
      assert.equal((await fetch(`${origin}/api/designs/workspace?product_id=f5000000-0000-4000-8000-000000000002`)).status,401);
      assert.equal((await fetch(`${origin}/api/designs/images/f5000000-0000-4000-8000-000000000002`)).status,401);
    } else {
      assert.equal((await fetch(`${origin}/sign-up`)).status,404);
      // Signed out: sign-in first, then back to the same design. No Staff shell is sent.
      const workspace = await fetch(`${origin}/consultant/design-workspace/f5000000-0000-4000-8000-000000000002`, { redirect: "manual" });
      assert.equal(workspace.status, 307);
      assert.equal(workspace.headers.get("location"), "/staff/login?return_to=%2Fconsultant%2Fdesign-workspace%2Ff5000000-0000-4000-8000-000000000002");
    }

    const loginPath = app.directory === "staff" ? "/staff/login" : "/login";
    const loginPage = await fetch(`${origin}${loginPath}`);
    assert.equal(loginPage.status, 200);
    const form = await loginPage.text();
    assert.match(form, /type="password"/);
    assert.match(form, /autoComplete="current-password"/i);
    assert.doesNotMatch(form, /Sign in with (Google|Facebook)/i);
    assert.equal((await fetch(`${origin}${app.directory === "staff" ? "/login" : "/staff/login"}`)).status, 404);
    const noSession = await fetch(`${origin}/api/auth/session`);
    assert.equal(noSession.status, 401);
    assert.match(noSession.headers.get("cache-control"), /no-store/);
    assert.equal((await fetch(`${origin}/api/auth/session?optional=1`)).status, 204);
    const missing = await fetch(`${origin}/no-such-page`);
    assert.equal(missing.status, 404);
    assert.match(await missing.text(), /Page not found/);

    const send = (path, body, requestOrigin = origin) => fetch(`${origin}/api/auth/${path}`, {
      method: "POST", headers: { Origin: requestOrigin, "Content-Type": "application/json" }, body,
    });
    assert.equal((await send("login", "{}", "https://evil.invalid")).status, 403);
    assert.equal((await send("login", "not-json")).status, 422);
    assert.equal((await send("login", JSON.stringify({ email: "x".repeat(5000) }))).status, 422);
    const unavailable = await send("login", JSON.stringify({ email: "synthetic@example.invalid", password: "synthetic password" }));
    assert.equal(unavailable.status, 503);
    assert.doesNotMatch(await unavailable.text(), /synthetic@example.invalid|synthetic password|DATABASE_URL|postgresql:\/\//);
    assert.equal((await send("logout", "{}", "https://evil.invalid")).status, 403);
    const signedOut = await send("logout", "{}");
    assert.equal(signedOut.status, 200);
    assert.match(signedOut.headers.get("set-cookie"), /Max-Age=0/);
    assert.match(signedOut.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Lax/);
    assert.equal((await signedOut.json()).return_to, loginPath);
  });
}
