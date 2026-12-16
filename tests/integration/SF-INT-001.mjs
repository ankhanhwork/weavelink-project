// SF-INT-001 · Customer session lifecycle (MFG-01, S05). Writes only a session that is revoked at the end.
import { Run, accounts, call, code, store, staff } from "./lib.mjs";

const run = new Run({ id: "SF-INT-001", title: "Customer session lifecycle", app: "Storefront", script: "tests/integration/SF-INT-001.mjs",
  requirement: "[MFG-01](../../../../../../../docs/spec/specs/spec-MFG-01.md) sign-in, session and sign-out; [S05](../../../../../../../docs/spec/screens/S05-customer-login.md)",
  dataset: "Synthetic demo Customer from `.env` (`DEMO_CUSTOMER_EMAIL`), plus one unregistered `example.invalid` address",
  preconditions: "Both local apps running. The demo Customer is verified and active",
  cleanup: "The session created in step 3 is signed out in step 7 and confirmed unusable in step 8. One failed sign-in attempt for an unregistered address is counted by the login limiter; no account data changes." });

const unknown = { email: `sf-int-001-${Date.now()}@example.invalid`, password: "Wrong-password-1" };
let r = await call(store, "POST", "/api/auth/login", { body: unknown });
run.step("Unregistered address → 401 with a generic message and no cookie", `${code(r)}, message "${r.json?.error?.message}", cookie ${r.headers.get("set-cookie") ? "set" : "not set"}`,
  r.status === 401 && r.json?.error?.code === "AUTHENTICATION_FAILED" && !r.headers.get("set-cookie"));

const [email, password] = accounts.customer;
r = await call(store, "POST", "/api/auth/login", { body: { email, password }, originHeader: "https://evil.example.invalid" });
run.step("Valid credentials from a foreign Origin → refused (403) and no cookie", `${code(r)}, cookie ${r.headers.get("set-cookie") ? "set" : "not set"}`,
  r.status === 403 && !r.headers.get("set-cookie"));

r = await call(store, "POST", "/api/auth/login", { body: { email, password } });
const raw = r.headers.get("set-cookie") ?? "", cookie = raw.split(";")[0];
const flags = ["HttpOnly", "SameSite", "Path=/"].filter(f => raw.toLowerCase().includes(f.toLowerCase()));
run.step("Valid credentials → 200, a session cookie that is HttpOnly with SameSite, and a safe return path", `${code(r)}, cookie flags ${flags.join(", ") || "none"}, return_to \`${r.json?.return_to}\``,
  r.status === 200 && !!cookie && flags.includes("HttpOnly") && flags.includes("SameSite") && /^\//.test(r.json?.return_to ?? "") && !String(r.json?.return_to).startsWith("//"));

r = await call(store, "GET", "/api/auth/session", { cookie });
run.step("GET /api/auth/session with the cookie → 200 and capability Customer", `${code(r)}, capability ${r.json?.capability}`, r.status === 200 && r.json?.capability === "Customer");

r = await call(staff, "GET", "/api/auth/session", { cookie });
run.step("The Customer cookie on the Staff portal → 401 (portals are isolated)", code(r), r.status === 401);

r = await call(store, "GET", "/api/auth/session");
run.step("No cookie → 401 AUTHENTICATION_REQUIRED", code(r), r.status === 401 && r.json?.error?.code === "AUTHENTICATION_REQUIRED");

r = await call(store, "POST", "/api/auth/logout", { cookie });
run.step("Sign out → 200 and the cookie is cleared", `${code(r)}, Set-Cookie ${/max-age=0|expires=thu, 01 jan 1970/i.test(r.headers.get("set-cookie") ?? "") || /=;/.test(r.headers.get("set-cookie") ?? "") ? "clears the session" : "does not clear the session"}`,
  r.status === 200 && /=;|max-age=0|expires=thu, 01 jan 1970/i.test(r.headers.get("set-cookie") ?? ""));

r = await call(store, "GET", "/api/auth/session", { cookie });
run.step("The old cookie after sign-out → 401 (revoked on the server, not only in the browser)", code(r), r.status === 401);

run.write(process.argv[2]);
