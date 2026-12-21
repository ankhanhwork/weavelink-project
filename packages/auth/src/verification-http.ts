import "server-only";
import { withAuthConnection } from "./database.ts";
import { clientIp, ensureMinimumResponseTime, failure, headers, originFor, readBody } from "./http.ts";
import { tokenHash, sameOrigin } from "./security.ts";
import { getSupabaseUser, resendSupabaseSignup, signInSupabase, signOutSupabase, signUpSupabase, SupabaseAuthError, SupabaseRateLimitError, verifySupabaseOtp } from "./supabase-auth.ts";
import { validateRegistration } from "./verification.ts";
import { sendPendingActivation } from "./recovery-http.ts";

const accepted = () => Response.json({ message: "If eligible, a verification email will be sent." }, { status: 202, headers });
const invalid = () => failure(422, "INVALID_INPUT", "Check the submitted details.");
const unavailable = () => failure(503, "AUTH_UNAVAILABLE", "This service is temporarily unavailable. Please try again.");
const denied = () => failure(403, "ORIGIN_DENIED", "This request is not allowed.");
const malformed = () => failure(400, "MALFORMED_REQUEST", "Check the submitted request.");
// Owner decision 2026-11-29 (supersedes the non-enumerating duplicate 202 in MFG-01/S04): say plainly that the email is taken.
const inUse = () => failure(409, "EMAIL_IN_USE", "This email is already in use. Enter a different email or sign in.");
const validEmail = (email: unknown): email is string => typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
const callbackUrl = () => new URL("/auth/callback", originFor("Customer")).toString();

export async function register(request: Request): Promise<Response> {
  const startedAt = Date.now();
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor("Customer"))) return denied();
    let body: Record<string, unknown>;
    try { body = await readBody(request); } catch { return malformed(); }
    let input: ReturnType<typeof validateRegistration>;
    try { input = validateRegistration(body); } catch { return invalid(); }
    const ipHash = tokenHash(clientIp(request));
    const [rateLimit, existing] = await withAuthConnection(async client => {
      const limit = await client.query("select app_private.reserve_registration_request($1) as allowed", [ipHash]);
      const user = await client.query(
        "select auth_user_id, active, customer_capability, verified_at, closed_at, anonymized_at from app_private.users where email=$1",
        [input.email],
      );
      return [Boolean(limit.rows[0].allowed), user.rows[0] ?? null] as const;
    });
    if (!rateLimit) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
    const pendingUnlinked = existing && existing.active && existing.customer_capability && !existing.verified_at
      && !existing.closed_at && !existing.anonymized_at && !existing.auth_user_id;
    // The typed password is ignored: only whoever reads that mailbox may set one.
    if (existing && await sendPendingActivation(input.email)) return failure(409, "ACTIVATION_SENT", "Dony already created an account for this email. We sent you a link: open it to set your password.");
    if (existing && !pendingUnlinked) return inUse();

    const auth = await signUpSupabase(input.email, input.password, input.full_name, callbackUrl());
    if (!auth) return invalid();
    if (!auth.created && auth.user.email_confirmed_at) {
      const proof = await signInSupabase(input.email, input.password);
      if (!proof) return inUse();
      await signOutSupabase(proof.accessToken);
    }
    await withAuthConnection(async client => {
      await client.query("select app_private.register_customer_auth($1,$2,$3)", [input.email, input.full_name, auth.user.id]);
      if (auth.user.email_confirmed_at) await client.query(
        "update app_private.users set verified_at=coalesce(verified_at,clock_timestamp()), updated_at=clock_timestamp(), version=version+1 where auth_user_id=$1 and customer_capability and active and closed_at is null",
        [auth.user.id],
      );
    });
    await ensureMinimumResponseTime(startedAt);
    return accepted();
  } catch (error) {
    if (error instanceof SupabaseRateLimitError) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
    return unavailable();
  }
}

export async function resendVerification(request: Request): Promise<Response> {
  const startedAt = Date.now();
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor("Customer"))) return denied();
    let body: Record<string, unknown>;
    try { body = await readBody(request); } catch { return malformed(); }
    if (!validEmail(body.email)) return invalid();
    const email = body.email.trim().toLowerCase();
    const result = await withAuthConnection(async client => {
      const limit = await client.query("select app_private.reserve_verification_request($1,$2) as allowed", [tokenHash(email), tokenHash(clientIp(request))]);
      if (!limit.rows[0].allowed) return { allowed: false, user: null };
      const result = await client.query("select user_id from app_private.users where email=$1 and active and closed_at is null and customer_capability and verified_at is null and auth_user_id is not null", [email]);
      return { allowed: true, user: result.rows[0] ?? null };
    });
    if (!result.allowed) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
    if (result.user) await resendSupabaseSignup(email, callbackUrl());
    await ensureMinimumResponseTime(startedAt);
    return accepted();
  } catch (error) {
    if (error instanceof SupabaseAuthError && error.status === 422) return invalid();
    if (error instanceof SupabaseRateLimitError) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
    return unavailable();
  }
}

export async function verifyEmail(request: Request): Promise<Response> {
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor("Customer"))) return denied();
    let body: Record<string, unknown>;
    try { body = await readBody(request); } catch { return malformed(); }
    // A2: the emailed link supplies a session token; the same email's 6-digit code is exchanged for one here.
    let accessToken = typeof body.access_token === "string" && body.access_token.length <= 8192 ? body.access_token : null;
    if (!accessToken) {
      if (!validEmail(body.email) || typeof body.code !== "string" || !/^\d{6}$/.test(body.code)) return invalid();
      accessToken = (await verifySupabaseOtp(body.email.trim().toLowerCase(), body.code, "email"))?.accessToken ?? null;
      if (!accessToken) return failure(409, "INVALID_TOKEN", "This code is invalid or expired. Request another email.");
    }
    const auth = await getSupabaseUser(accessToken);
    await signOutSupabase(accessToken).catch(() => {});
    if (!auth || !auth.email_confirmed_at) return failure(409, "INVALID_TOKEN", "This link is invalid or expired. Request another email.");
    const result = await withAuthConnection(client => client.query(
      `update app_private.users set auth_user_id=$1, verified_at=coalesce(verified_at,clock_timestamp()), updated_at=clock_timestamp(), version=version+1
       where email=$2 and customer_capability and active and closed_at is null and (auth_user_id is null or auth_user_id=$1)
       returning user_id`, [auth.id, auth.email],
    ));
    return result.rowCount
      ? Response.json({ message: "Email verified. You can sign in.", email: auth.email }, { headers })
      : failure(409, "INVALID_TOKEN", "This link is invalid or expired. Request another email.");
  } catch (error) {
    if (error instanceof SupabaseRateLimitError) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
    return unavailable();
  }
}
