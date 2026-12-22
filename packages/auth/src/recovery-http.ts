import "server-only";
import { log } from "./telemetry.ts";
import { randomBytes } from "node:crypto";
import { withAuthConnection } from "./database.ts";
import { clientIp, ensureMinimumResponseTime, failure, headers, originFor, readBody } from "./http.ts";
import { sameOrigin, tokenHash } from "./security.ts";
import { getSupabaseUser, recoverSupabase, signOutSupabase, SupabaseAuthError, SupabaseRateLimitError, updateSupabasePassword, verifySupabaseOtp } from "./supabase-auth.ts";
import type { Portal } from "./security.ts";

const unavailable = () => failure(503, "AUTH_UNAVAILABLE", "This service is temporarily unavailable. Please try again.");
const denied = () => failure(403, "ORIGIN_DENIED", "This request is not allowed.");
const malformed = () => failure(400, "MALFORMED_REQUEST", "Check the submitted request.");
const invalid = () => failure(422, "INVALID_INPUT", "Check the submitted details.");
const accepted = () => Response.json({ message: "If the account is eligible, a password reset email will be sent." }, { status: 202, headers });
const validEmail = (email: unknown): email is string => typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
const resetUrl = (portal: Portal, state: string) => {
  const url = new URL(portal === "Customer" ? "/reset-password" : "/staff/reset-password", originFor(portal));
  url.searchParams.set("state", state);
  return url.href;
};
const eligibleAccount = `select u.user_id, u.auth_user_id
  from app_private.users u left join app_private.staff_accounts s on s.user_id=u.user_id
  where u.email=$1 and u.active and u.closed_at is null and u.auth_user_id is not null and
    (($2='Customer' and u.customer_capability and u.verified_at is not null) or ($2='Staff' and s.status='Active'))
  for update of u`;
const invalidToken = () => failure(409, "INVALID_TOKEN", "This link or code is invalid or expired. Request a new reset email.");

/** Added from the Sales pipeline and never activated: signing up or asking for a reset sends the way in again. */
export async function sendPendingActivation(email: string): Promise<boolean> {
  const pending = await withAuthConnection(async client => (await client.query(
    "select 1 from app_private.users where email=$1 and customer_capability and active and closed_at is null and invited_at is not null and verified_at is null", [email])).rows.length > 0);
  if (pending) await recoverSupabase(email, new URL("/activate", originFor("Customer")).href);
  return pending;
}
class RecoveryDeliveryError extends Error {}

export async function requestPasswordReset(request: Request, portal: Portal): Promise<Response> {
  const startedAt = Date.now();
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor(portal))) return denied();
    let body: Record<string, unknown>;
    try { body = await readBody(request); } catch { return malformed(); }
    if (!validEmail(body.email)) return invalid();
    const email = body.email.trim().toLowerCase();
    const allowed = await withAuthConnection(async client => {
      const limit = await client.query("select app_private.reserve_verification_request($1,$2) as allowed", [tokenHash(email), tokenHash(clientIp(request))]);
      return Boolean(limit.rows[0].allowed);
    });
    if (!allowed) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");

    if (portal === "Customer" && await sendPendingActivation(email).catch(error => { log("error", "activation delivery unavailable"); if (error instanceof SupabaseRateLimitError) throw error; return true; })) {
      await ensureMinimumResponseTime(startedAt);
      return accepted();
    }

    await withAuthConnection(async client => {
      const account = (await client.query(eligibleAccount, [email, portal])).rows[0];
      if (!account) return;
      const state = randomBytes(32).toString("hex");
      await client.query(
        `insert into app_private.password_recovery_requests(user_id, portal, link_hash, expires_at)
         values($1, $2, $3, clock_timestamp() + interval '30 minutes')
         on conflict(user_id) do update set portal=excluded.portal, link_hash=excluded.link_hash,
           expires_at=excluded.expires_at, consumed_at=null`, [account.user_id, portal, tokenHash(state)],
      );
      try { await recoverSupabase(email, resetUrl(portal, state)); }
      catch { throw new RecoveryDeliveryError(); }
    });
    await ensureMinimumResponseTime(startedAt);
    return accepted();
  } catch (error) {
    if (error instanceof RecoveryDeliveryError) {
      log("error", "password recovery delivery unavailable");
      await ensureMinimumResponseTime(startedAt);
      return accepted();
    }
    return unavailable();
  }
}

export async function resetPassword(request: Request, portal: Portal): Promise<Response> {
  let accessToken: string | null = null;
  let changed = false;
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor(portal))) return denied();
    let body: Record<string, unknown>;
    try { body = await readBody(request, 10_240); } catch { return malformed(); }
    if (typeof body.password !== "string" || typeof body.confirmation !== "string" || [...body.password].length < 12
      || [...body.password].length > 128 || body.password !== body.confirmation) return invalid();
    const password = body.password;
    let email: string, linkHash: string | null = null;
    let linkUser: Awaited<ReturnType<typeof getSupabaseUser>> = null;
    const code = body.code;
    if (typeof body.access_token === "string") {
      if (body.access_token.length > 8192 || typeof body.state !== "string" || !/^[0-9a-f]{64}$/.test(body.state)) return invalidToken();
      linkHash = tokenHash(body.state);
      linkUser = await getSupabaseUser(body.access_token);
      if (!linkUser) return invalidToken();
      email = linkUser.email;
    } else {
      if (!validEmail(body.email) || typeof code !== "string" || !/^\d{6}$/.test(code)) return invalid();
      email = body.email.trim().toLowerCase();
    }

    changed = await withAuthConnection(async client => {
      const user = (await client.query(eligibleAccount, [email, portal])).rows[0];
      if (!user) return false;
      const pending = await client.query(
        `select 1 from app_private.password_recovery_requests
         where user_id=$1 and portal=$2 and ($3::text is null or link_hash=$3)
           and expires_at > clock_timestamp() and consumed_at is null`, [user.user_id, portal, linkHash],
      );
      if (!pending.rows.length) return false;

      if (linkUser) {
        if (linkUser.id !== user.auth_user_id) return false;
        accessToken = body.access_token as string;
      } else {
        const verified = await verifySupabaseOtp(email, code as string, "recovery");
        if (!verified || verified.user.id !== user.auth_user_id) return false;
        accessToken = verified.accessToken;
      }
      await client.query("update app_private.password_recovery_requests set consumed_at=clock_timestamp() where user_id=$1", [user.user_id]);
      await client.query("update app_private.sessions set revoked_at=clock_timestamp() where user_id=$1 and revoked_at is null", [user.user_id]);
      await updateSupabasePassword(accessToken, password);
      await client.query("update app_private.users set version=version+1, updated_at=clock_timestamp() where user_id=$1", [user.user_id]);
      return true;
    });
    if (!changed) return invalidToken();
    return Response.json({ message: "Password updated. Sign in with your new password." }, { headers });
  } catch (error) {
    if (error instanceof SupabaseAuthError && [400, 401].includes(error.status)) return invalidToken();
    if (error instanceof SupabaseAuthError && error.status === 422) return invalid();
    if (error instanceof SupabaseRateLimitError) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
    return unavailable();
  } finally {
    if (accessToken) await signOutSupabase(accessToken, changed ? "global" : "local").catch(() => {});
  }
}

/** A customer added from the Sales pipeline proves the emailed link (or code) and chooses their own password. */
export async function activateAccount(request: Request): Promise<Response> {
  let accessToken: string | null = null;
  const stale = () => failure(409, "INVALID_TOKEN", "This link or code is invalid or expired. Ask Dony to send a new one.");
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor("Customer"))) return denied();
    let body: Record<string, unknown>;
    try { body = await readBody(request, 10_240); } catch { return malformed(); }
    const password = body.password;
    if (typeof password !== "string" || password !== body.confirmation || [...password].length < 12 || [...password].length > 128) return invalid();
    let identity: Awaited<ReturnType<typeof getSupabaseUser>>;
    if (typeof body.access_token === "string" && body.access_token.length <= 8192) {
      identity = await getSupabaseUser(body.access_token);
      accessToken = identity ? body.access_token : null;
    } else {
      if (!validEmail(body.email) || typeof body.code !== "string" || !/^\d{6}$/.test(body.code)) return invalid();
      const email = body.email.trim().toLowerCase();
      const verified = (await verifySupabaseOtp(email, body.code, "invite")) ?? (await verifySupabaseOtp(email, body.code, "email")) ?? (await verifySupabaseOtp(email, body.code, "recovery"));
      identity = verified?.user ?? null;
      accessToken = verified?.accessToken ?? null;
    }
    if (!identity || !accessToken) return stale();
    const done = await withAuthConnection(async client => {
      const user = (await client.query(
        `select user_id from app_private.users where auth_user_id=$1 and email=$2 and customer_capability and active
         and closed_at is null and invited_at is not null and verified_at is null for update`, [identity.id, identity.email])).rows[0];
      if (!user) return false;
      await updateSupabasePassword(accessToken!, password);
      await client.query("update app_private.users set verified_at=clock_timestamp(), version=version+1, updated_at=clock_timestamp() where user_id=$1", [user.user_id]);
      return true;
    });
    if (!done) return stale();
    return Response.json({ email: identity.email }, { headers });
  } catch (error) {
    if (error instanceof SupabaseAuthError && [400, 401].includes(error.status)) return stale();
    if (error instanceof SupabaseAuthError && error.status === 422) return invalid();
    if (error instanceof SupabaseRateLimitError) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
    return unavailable();
  } finally {
    if (accessToken) await signOutSupabase(accessToken).catch(() => {});
  }
}
