import "server-only";
import { withAuthConnection } from "@weavelink/auth/catalog-db";
import { failure, headers, originFor, readBody } from "@weavelink/auth/server";
import { readSessionToken, sameOrigin, tokenHash } from "@weavelink/auth/security";
import {
  requestSupabaseEmailChange, signInSupabase, signOutSupabase, SupabaseAuthError,
  SupabaseEmailUnconfirmed, SupabaseRateLimitError, updateSupabasePassword,
} from "@weavelink/auth/supabase-auth";
import type { PoolClient } from "pg";

type StaffProfile = { full_name: string; email: string; pending_email: string | null; role: string; roles: string[]; version: string };
const unavailable = () => failure(503, "PROFILE_UNAVAILABLE", "Your profile is temporarily unavailable.");
const unauthorized = () => failure(401, "AUTHENTICATION_REQUIRED", "Please sign in.");
const invalid = () => failure(422, "INVALID_INPUT", "Check the submitted details and try again.");
const conflict = () => failure(409, "VERSION_CONFLICT", "Your profile changed. Reload it before saving again.");

async function resolveProfile(client: PoolClient, hash: string) {
  const result = await client.query<StaffProfile & { user_id: string; auth_user_id: string | null }>(
    `select u.full_name, u.email, s.capability as role, a.roles, u.version::text, u.user_id, u.auth_user_id,
            case when u.pending_email_version=u.version and u.pending_email_expires_at>clock_timestamp()
              then u.pending_email end as pending_email
       from app_private.resolve_session($1, 'Staff') s
       join app_private.users u on u.user_id = s.user_id
       join app_private.staff_accounts a on a.user_id = s.user_id`, [hash],
  );
  return result.rows[0];
}

export async function staffProfile(request: Request): Promise<Response> {
  const token = readSessionToken(request.headers.get("cookie"), "Staff");
  if (!token) return unauthorized();
  const hash = tokenHash(token);
  try {
    if (request.method === "GET") {
      const profile = await withAuthConnection(client => resolveProfile(client, hash));
      if (!profile) return unauthorized();
      const { full_name, email, pending_email, role, roles, version } = profile;
      return Response.json({ full_name, email, pending_email, role, roles, version }, { headers });
    }

    const origin = originFor("Staff");
    if (!sameOrigin(request.headers.get("origin"), origin)) return failure(403, "ORIGIN_DENIED", "This request is not allowed.");
    let body: Record<string, unknown>;
    try { body = await readBody(request); } catch { return invalid(); }
    const version = body.expected_version;
    if (typeof version !== "string" || !/^[1-9]\d{0,18}$/.test(version)) return invalid();
    const action = body.action;
    if (action !== "name" && action !== "email" && action !== "password") return invalid();
    const fields = {
      name: ["full_name"],
      email: ["email", "current_password"],
      password: ["current_password", "password", "confirmation"],
    }[action];
    if (Object.keys(body).some(key => !["action", "expected_version", ...fields].includes(key))) return invalid();
    const name = typeof body.full_name === "string" ? body.full_name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const current = typeof body.current_password === "string" ? body.current_password : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (action === "name" && (!name || [...name].length > 100 || name.includes("\0"))) return invalid();
    if (action !== "name" && (!current || current.length > 512)) return invalid();
    if (action === "email" && (email.length > 254 || email.includes("\0") || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return invalid();
    if (action === "password" && (password === current || password !== body.confirmation || [...password].length < 12 || [...password].length > 128)) return invalid();

    return await withAuthConnection(async client => {
      // Take the identity lock before touching any session, as staff suspension and session issuance do.
      const { rows: [ownSession] } = await client.query<{ session_id: string }>(
        `select s.session_id from app_private.sessions s join app_private.users u on u.user_id = s.user_id
          where s.token_hash = 'Staff:' || $1 and s.revoked_at is null
            and least(s.idle_expires_at, s.absolute_expires_at) > clock_timestamp()
          for update of u`, [hash],
      );
      if (!ownSession) return unauthorized();
      const profile = await resolveProfile(client, hash);
      if (!profile) return unauthorized();
      if (profile.version !== version) return conflict();
      const userId = profile.user_id;

      if (action === "name") {
        if (name !== profile.full_name) {
          await client.query("update app_private.users set full_name=$2, version=version+1, updated_at=clock_timestamp() where user_id=$1", [userId, name]);
        }
        return Response.json({ message: "Name saved." }, { headers });
      }

      const auth = await signInSupabase(profile.email, current);
      try {
        if (!auth || auth.user.id !== profile.auth_user_id) return failure(403, "REAUTHENTICATION_FAILED", "Check your current password.");
        if (action === "email") {
          if (email === profile.email) return invalid();
          await client.query("select pg_advisory_xact_lock(hashtextextended($1,0))", [`profile-email:${email}`]);
          const duplicate = await client.query(
            `select 1 from app_private.users where email=$1 or (
               pending_email=$1 and user_id<>$2 and pending_email_version=version
               and pending_email_expires_at>clock_timestamp()
             )`, [email, userId],
          );
          if (duplicate.rows.length) return failure(409, "EMAIL_IN_USE", "That email is already in use.");
          await client.query(
            `update app_private.users set pending_email=$2, pending_email_session=$3, pending_email_version=version+1,
               pending_email_expires_at=clock_timestamp()+interval '24 hours',
               version=version+1, updated_at=clock_timestamp() where user_id=$1`, [userId, email, ownSession.session_id],
          );
          await requestSupabaseEmailChange(auth.accessToken, email, new URL("/profile", origin).href);
          return Response.json({ message: "Check your inboxes for confirmation. Your current email remains active until verification completes." }, { status: 202, headers });
        }

        await client.query("update app_private.sessions set revoked_at=clock_timestamp() where user_id=$1 and session_id<>$2 and revoked_at is null",
          [userId, ownSession.session_id]);
        await updateSupabasePassword(auth.accessToken, password);
        await client.query("update app_private.users set version=version+1, updated_at=clock_timestamp() where user_id=$1", [userId]);
        return Response.json({ message: "Password changed. Other sessions have been signed out." }, { headers });
      } finally {
        if (auth) await signOutSupabase(auth.accessToken).catch(() => {});
      }
    });
  } catch (error) {
    if (error instanceof SupabaseEmailUnconfirmed) return failure(403, "REAUTHENTICATION_FAILED", "Check your current password.");
    if (error instanceof SupabaseRateLimitError) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
    if (error instanceof SupabaseAuthError && error.status === 422) return invalid();
    return unavailable();
  }
}
