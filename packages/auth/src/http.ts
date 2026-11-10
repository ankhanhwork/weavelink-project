import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { withAuthConnection } from "./database.ts";
import { readSessionToken, safeReturnTo, sameOrigin, sessionCookie, tokenHash, verifyPassword } from "./security.ts";
import { createSupabaseUser, setSupabasePassword, signInSupabase, signOutSupabase, type SupabaseLogin } from "./supabase-auth.ts";
import type { Portal } from "./security.ts";

export const headers = { "Cache-Control": "no-store", Vary: "Cookie" };
export async function ensureMinimumResponseTime(startedAt: number, minimumMs = 750): Promise<void> {
  const remaining = minimumMs - (Date.now() - startedAt);
  if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining));
}
export const failure = (status: number, code: string, message: string) => Response.json(
  { error: { code, message, field_errors: {}, request_id: randomUUID() } }, { status, headers });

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

export async function readBody(request: Request, maxBytes=4096): Promise<Record<string, unknown>> {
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
      const reservation = await client.query("select app_private.reserve_login_attempt($1,$2) as allowed", [accountKey, ipKey]);
      return Boolean(reservation.rows[0].allowed);
    });
    if (!reservation) return failure(429, "RATE_LIMITED", "Too many sign-in attempts. Try again later.");

    const result = await withAuthConnection(async client => {
      const found = await client.query("select user_id, auth_user_id, email, full_name, password_hash, active, closed_at, verified_at, customer_capability from app_private.users where email=$1", [email]);
      const user = found.rows[0];
      const staff = user && portal === "Staff" ? await client.query("select role from app_private.staff_accounts where user_id=$1 and status='Active'", [user.user_id]) : null;
      const eligible = user?.active && !user.closed_at && (portal === "Customer" ? user.customer_capability && user.verified_at : staff?.rows[0]);
      return { user, staff: staff?.rows[0], eligible: Boolean(eligible) };
    });
    if (!result.user || !result.eligible) {
      await verifyPassword(password, result.user?.password_hash ?? null);
      return failure(401, "AUTHENTICATION_FAILED", "Sign-in failed. Check your details and try again.");
    }

    auth = await signInSupabase(email, password);
    let legacyVerified = false;
    if (result.user.auth_user_id) {
      if (!auth && result.user.password_hash) {
        legacyVerified = await verifyPassword(password, result.user.password_hash);
        if (legacyVerified) {
          await setSupabasePassword(result.user.auth_user_id, password);
          auth = await signInSupabase(email, password);
        }
      }
      if (!auth || auth.user.id !== result.user.auth_user_id) return await rejectedLogin(auth);
    } else {
      legacyVerified = await verifyPassword(password, result.user.password_hash ?? null);
      if (!legacyVerified) return await rejectedLogin(auth);
      if (!auth) {
        await createSupabaseUser(email, password, result.user.full_name, portal === "Staff" || Boolean(result.user.verified_at));
        auth = await signInSupabase(email, password);
      }
      if (!auth) return await rejectedLogin(auth);
    }

    const linked = await withAuthConnection(async client => {
      const locked = await client.query("select user_id, auth_user_id, password_hash, active, closed_at, verified_at, customer_capability from app_private.users where user_id=$1 for update", [result.user.user_id]);
      const current = locked.rows[0];
      if (!current || !current.active || current.closed_at || (portal === "Customer" && (!current.customer_capability || !current.verified_at))) return null;
      if (current.auth_user_id && current.auth_user_id !== auth!.user.id) return null;
      if (!current.auth_user_id) {
        if (!legacyVerified || current.password_hash !== result.user.password_hash) return null;
        await client.query("update app_private.users set auth_user_id=$1, password_hash=null, updated_at=clock_timestamp() where user_id=$2 and auth_user_id is null", [auth!.user.id, current.user_id]);
      } else if (current.password_hash !== null) {
        await client.query("update app_private.users set password_hash=null, updated_at=clock_timestamp() where user_id=$1", [current.user_id]);
      }
      const staff = portal === "Staff" ? await client.query("select role from app_private.staff_accounts where user_id=$1 and status='Active'", [current.user_id]) : null;
      if (portal === "Staff" && !staff?.rows[0]) return null;
      return { user_id: current.user_id, role: staff?.rows[0]?.role as string | undefined };
    });
    if (!linked) return await rejectedLogin(auth);
    await signOutSupabase(auth.accessToken);
    auth = null;

    const token = randomBytes(32).toString("hex");
    return await withAuthConnection(async client => {
      await client.query("select app_private.issue_session($1,$2,$3)", [linked.user_id, tokenHash(token), portal]);
      await client.query("select app_private.release_login_attempt($1,$2)", [accountKey, ipKey]);
      const returnTo = portal === "Staff" && linked.role === "SystemAdmin" ? `${originFor("Customer")}/` : safeReturnTo(body.return_to, portal);
      return Response.json({ return_to: returnTo }, { headers: { ...headers, "Set-Cookie": sessionCookie(portal, token) } });
    });
  } catch {
    if (auth) await signOutSupabase(auth.accessToken).catch(() => {});
    return failure(503, "AUTH_UNAVAILABLE", "Sign-in is temporarily unavailable. Please try again later.");
  }
}

async function rejectedLogin(auth: SupabaseLogin | null): Promise<Response> {
  if (auth) await signOutSupabase(auth.accessToken).catch(() => {});
  return failure(401, "AUTHENTICATION_FAILED", "Sign-in failed. Check your details and try again.");
}

export async function session(request: Request, portal: Portal): Promise<Response> {
  const token = readSessionToken(request.headers.get("cookie"), portal);
  if (!token) return failure(401, "AUTHENTICATION_REQUIRED", "Please sign in.");
  try {
    const identity = await withAuthConnection(async client => {
      const result = await client.query("select user_id, capability from app_private.resolve_session($1,$2)", [tokenHash(token), portal]);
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
