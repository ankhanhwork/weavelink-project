import "server-only";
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
const resetUrl = (portal: Portal) => new URL(portal === "Customer" ? "/reset-password" : "/staff/reset-password", originFor(portal)).toString();

export async function requestPasswordReset(request: Request, portal: Portal): Promise<Response> {
  const startedAt = Date.now();
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor(portal))) return denied();
    let body: Record<string, unknown>;
    try { body = await readBody(request); } catch { return malformed(); }
    if (!validEmail(body.email)) return invalid();
    const email = body.email.trim().toLowerCase();
    const record = await withAuthConnection(async client => {
      const limit = await client.query("select app_private.reserve_verification_request($1,$2) as allowed", [tokenHash(email), tokenHash(clientIp(request))]);
      if (!limit.rows[0].allowed) return { limited: true as const, user: null };
      const result = await client.query(
        `select u.user_id
         from app_private.users u left join app_private.staff_accounts s on s.user_id=u.user_id
         where u.email=$1 and u.active and u.closed_at is null and u.auth_user_id is not null and
           (($2='Customer' and u.customer_capability and u.verified_at is not null) or ($2='Staff' and s.status='Active'))`, [email, portal],
      );
      return { limited: false as const, user: result.rows[0] ?? null };
    });
    if (record.limited) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
    if (!record.user) { await ensureMinimumResponseTime(startedAt); return accepted(); }

    await recoverSupabase(email, resetUrl(portal));
    await ensureMinimumResponseTime(startedAt);
    return accepted();
  } catch (error) {
    if (error instanceof SupabaseRateLimitError) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
    return unavailable();
  }
}

export async function resetPassword(request: Request, portal: Portal): Promise<Response> {
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor(portal))) return denied();
    let body: Record<string, unknown>;
    try { body = await readBody(request); } catch { return malformed(); }
    if (typeof body.password !== "string" || typeof body.confirmation !== "string" || [...body.password].length < 12
      || [...body.password].length > 128 || body.password !== body.confirmation) return invalid();
    // A2: the reset link supplies a session token; the emailed 6-digit code is exchanged for one here.
    let accessToken = typeof body.access_token === "string" && body.access_token.length <= 8192 ? body.access_token : null;
    if (!accessToken) {
      if (!validEmail(body.email) || typeof body.code !== "string" || !/^\d{6}$/.test(body.code)) return invalid();
      accessToken = (await verifySupabaseOtp(body.email.trim().toLowerCase(), body.code, "recovery"))?.accessToken ?? null;
      if (!accessToken) return failure(409, "INVALID_TOKEN", "This code is invalid or expired. Request a new reset email.");
    }
    const auth = await getSupabaseUser(accessToken);
    // Supabase uses one expiry for every email; S07/S10 keep reset tokens to 30 minutes.
    if (!auth || !auth.recovery_sent_at || Date.now() - Date.parse(auth.recovery_sent_at) > 30 * 60 * 1000) {
      await signOutSupabase(accessToken, "global").catch(() => {});
      return failure(409, "INVALID_TOKEN", "This link is invalid or expired. Request a new reset email.");
    }

    const authorized = await withAuthConnection(async client => {
      const result = await client.query(
        `select u.user_id, u.auth_user_id
         from app_private.users u left join app_private.staff_accounts s on s.user_id=u.user_id
         where u.email=$1 and u.active and u.closed_at is null and
           (($2='Customer' and u.customer_capability and u.verified_at is not null) or ($2='Staff' and s.status='Active'))`, [auth.email, portal],
      );
      const user = result.rows[0];
      if (!user || user.auth_user_id !== auth.id) return null;
      await client.query("update app_private.sessions set revoked_at=clock_timestamp() where user_id=$1 and revoked_at is null", [user.user_id]);
      return user.user_id as string;
    });
    if (!authorized) return failure(409, "INVALID_TOKEN", "This link is invalid or expired. Request a new reset email.");

    await updateSupabasePassword(accessToken, body.password);
    await signOutSupabase(accessToken, "global").catch(() => {});
    return Response.json({ message: "Password updated. Sign in with your new password." }, { headers });
  } catch (error) {
    if (error instanceof SupabaseAuthError && [400, 401].includes(error.status)) return failure(409, "INVALID_TOKEN", "This link is invalid or expired. Request a new reset email.");
    if (error instanceof SupabaseAuthError && error.status === 422) return invalid();
    if (error instanceof SupabaseRateLimitError) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
    return unavailable();
  }
}
