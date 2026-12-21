import "server-only";
import { randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { withAuthConnection } from "./database.ts";
import { readSessionToken, safeReturnTo, sameOrigin, sessionCookie, staffHome, tokenHash } from "./security.ts";
import { signInSupabase, signOutSupabase, SupabaseEmailUnconfirmed, type SupabaseLogin } from "./supabase-auth.ts";
import { requestId } from "./telemetry.ts";
import type { Portal } from "./security.ts";

export const headers = { "Cache-Control": "no-store", Vary: "Cookie" };
export async function ensureMinimumResponseTime(startedAt: number, minimumMs = 750): Promise<void> {
  const remaining = minimumMs - (Date.now() - startedAt);
  if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining));
}
export const failure = (status: number, code: string, message: string) => Response.json(
  { error: { code, message, field_errors: {}, request_id: requestId() } }, { status, headers });

export function originFor(portal: Portal): string {
  const raw = process.env[portal === "Customer" ? "STOREFRONT_ORIGIN" : "STAFF_ORIGIN"];
  if (!raw) throw new Error("Portal origin is not configured");
  const url = new URL(raw);
  if (url.origin !== raw || (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))) {
    throw new Error("Invalid portal origin");
  }
  return url.origin;
}

export function clientIp(request: Request): string {
  // Only trust the forwarding header supplied by the supported Vercel host.
  if (process.env.VERCEL !== "1") return "127.0.0.1";
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ?? "";
  return isIP(ip) ? ip : "unknown";
}

export async function readBody(request: Request | Response, maxBytes=4096): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new Error("Invalid JSON request");
  if (!request.body) throw new Error("Missing body");
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > maxBytes) { await reader.cancel(); throw new Error("Request too large"); }
      parts.push(value);
    }
  } finally { reader.releaseLock(); }
  const value = JSON.parse(Buffer.concat(parts).toString("utf8"));
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid object");
  return value;
}

export async function login(request: Request, portal: Portal): Promise<Response> {
  let auth: SupabaseLogin | null = null;
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor(portal))) return failure(403, "ORIGIN_DENIED", "This request is not allowed.");
    let body: Record<string, unknown>;
    try { body = await readBody(request); } catch { return failure(422, "INVALID_INPUT", "Check your email and password."); }
    if (typeof body.email !== "string" || body.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) || typeof body.password !== "string" || body.password.length > 512) {
      return failure(422, "INVALID_INPUT", "Check your email and password.");
    }
    const email = body.email.trim().toLowerCase();
    const password = body.password;
    const accountKey = tokenHash(email);
    const ipKey = tokenHash(clientIp(request));
    const reservation = await withAuthConnection(async client => {
      const reservation = await client.query("select app_private.reserve_login_attempt($1,$2) as allowed, clock_timestamp() as started_at", [accountKey, ipKey]);
      return reservation.rows[0];
    });
    if (!reservation.allowed) return failure(429, "RATE_LIMITED", "Too many sign-in attempts. Try again later.");

    // Supabase Auth owns the password; WeaveLink only maps the confirmed identity to a portal capability.
    // Owner decision 2026-11-23 (QA report, overrides S05 #7/#11): after a correct password, say plainly that the email is unverified so only then the resend form appears.
    try { auth = await signInSupabase(email, password); }
    catch (error) { if (portal === "Customer" && error instanceof SupabaseEmailUnconfirmed) return unverifiedLogin(); throw error; }
    if (!auth) return rejectedLogin();
    const identity = auth.user;
    await signOutSupabase(auth.accessToken);
    auth = null;

    const token = randomBytes(32).toString("hex");
    return await withAuthConnection(async client => {
      // Serialize issuance with password changes and role changes on the same identity.
      const current = (await client.query(
        "select user_id, active, closed_at, verified_at, customer_capability from app_private.users where auth_user_id=$1 and email=$2 and updated_at <= $3 for update",
        [identity.id, email, reservation.started_at],
      )).rows[0];
      if (!current || !current.active || current.closed_at) return rejectedLogin();
      if (portal === "Customer") {
        if (!current.customer_capability) return rejectedLogin();
        if (!current.verified_at && !identity.email_confirmed_at) return unverifiedLogin();
        // A code or link confirmed in Supabase activates the pending Customer even if the callback page was skipped.
        if (!current.verified_at) await client.query("update app_private.users set verified_at=clock_timestamp(), updated_at=clock_timestamp(), version=version+1 where user_id=$1", [current.user_id]);
      }
      const staff = portal === "Staff" ? await client.query("select role, roles from app_private.staff_accounts where user_id=$1 and status='Active'", [current.user_id]) : null;
      const grants = staff?.rows[0]?.roles as string[] | undefined;
      const role = ["SalesAdmin", "Sales", "SystemAdmin"].find(value => grants?.includes(value)) ?? staff?.rows[0]?.role;
      if (portal === "Staff" && !role) return rejectedLogin();
      await client.query("select app_private.issue_session($1,$2,$3)", [current.user_id, tokenHash(token), portal]);
      await client.query("select app_private.release_login_attempt($1,$2)", [accountKey, ipKey]);
      const safeReturn = safeReturnTo(body.return_to, portal);
      const profileReturn = body.return_to === "/profile" || body.return_to === "/profile/change-password";
      const systemReturn = safeReturn.startsWith("/system/");
      const returnTo = portal === "Staff" && (safeReturn !== body.return_to || (role === "SystemAdmin" && !profileReturn && !systemReturn))
        ? staffHome(role) : safeReturn;
      return Response.json({ return_to: returnTo }, { headers: { ...headers, "Set-Cookie": sessionCookie(portal, token) } });
    });
  } catch {
    if (auth) await signOutSupabase(auth.accessToken).catch(() => {});
    return failure(503, "AUTH_UNAVAILABLE", "Sign-in is temporarily unavailable. Please try again later.");
  }
}

function unverifiedLogin(): Response {
  return failure(403, "EMAIL_NOT_VERIFIED", "Your email is not verified yet. Request a new verification email below.");
}

function rejectedLogin(): Response {
  return failure(401, "AUTHENTICATION_FAILED", "Sign-in failed. Check your details and try again.");
}

export async function session(request: Request, portal: Portal): Promise<Response> {
  const token = readSessionToken(request.headers.get("cookie"), portal);
  if (!token) return failure(401, "AUTHENTICATION_REQUIRED", "Please sign in.");
  try {
    const identity = await withAuthConnection(async client => {
      // full_name lets the Storefront greet the signed-in customer (S14-04); no other profile data is exposed.
      const result = await client.query(
        portal === "Staff"
          ? "select s.user_id, s.capability, u.full_name, a.roles from app_private.resolve_session($1,$2) s join app_private.users u on u.user_id=s.user_id join app_private.staff_accounts a on a.user_id=s.user_id"
          : "select s.user_id, s.capability, u.full_name from app_private.resolve_session($1,$2) s left join app_private.users u on u.user_id=s.user_id",
        [tokenHash(token), portal]);
      return result.rows[0];
    });
    return identity ? Response.json(identity, { headers }) : failure(401, "AUTHENTICATION_REQUIRED", "Please sign in.");
  } catch { return failure(503, "AUTH_UNAVAILABLE", "Authentication is temporarily unavailable."); }
}

export async function logout(request: Request, portal: Portal): Promise<Response> {
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor(portal))) return failure(403, "ORIGIN_DENIED", "This request is not allowed.");
    const token = readSessionToken(request.headers.get("cookie"), portal);
    if (token) await withAuthConnection(client => client.query("select app_private.revoke_session($1,$2)", [tokenHash(token), portal]));
    return Response.json({ return_to: portal === "Customer" ? "/login" : "/staff/login" }, { headers: { ...headers, "Set-Cookie": sessionCookie(portal, "") } });
  } catch { return failure(503, "AUTH_UNAVAILABLE", "Sign-out is temporarily unavailable. Please try again."); }
}
