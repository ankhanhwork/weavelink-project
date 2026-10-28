import "server-only";
import { randomUUID } from "node:crypto";
import { withAuthConnection } from "./database.ts";
import { clientIp, failure, headers, originFor, readBody } from "./http.ts";
import { hashPassword, sameOrigin, tokenHash } from "./security.ts";
import { validateRegistration, verificationToken } from "./verification.ts";

const accepted = () => Response.json({ message: "If eligible, a verification email will be sent." }, { status: 202, headers });
const invalid = () => failure(422, "INVALID_INPUT", "Check the submitted details.");
const unavailable = () => failure(503, "AUTH_UNAVAILABLE", "This service is temporarily unavailable. Please try again.");
const denied = () => failure(403, "ORIGIN_DENIED", "This request is not allowed.");
const malformed = () => failure(400, "MALFORMED_REQUEST", "Check the submitted request.");

export async function register(request: Request): Promise<Response> {
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor("Customer"))) return denied();
    let body: Record<string, unknown>;
    try { body = await readBody(request); } catch { return malformed(); }
    let input: ReturnType<typeof validateRegistration>;
    try { input = validateRegistration(body); } catch { return invalid(); }
    // Derivation key must be configured before creating any pending identity.
    const tokenId = randomUUID();
    const hash = tokenHash(verificationToken(tokenId));
    return await withAuthConnection(async client => {
      // shortcut: hashed rate buckets await cleanup with the scheduled worker.
      const limit = await client.query("select app_private.reserve_registration_request($1) as allowed", [tokenHash(clientIp(request))]);
      if (!limit.rows[0].allowed) return failure(429,"RATE_LIMITED","Too many requests. Try again later.");
      const passwordHash = await hashPassword(input.password);
      await client.query("select app_private.register_customer($1,$2,$3,$4,$5)", [input.email, input.full_name, passwordHash, tokenId, hash]);
      return accepted();
    });
  } catch { return unavailable(); }
}

export async function resendVerification(request: Request): Promise<Response> {
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor("Customer"))) return denied();
    let body: Record<string, unknown>;
    try { body = await readBody(request); } catch { return malformed(); }
    if (typeof body.email !== "string") return invalid();
    const email = body.email.trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return invalid();
    const tokenId = randomUUID();
    const hash = tokenHash(verificationToken(tokenId));
    return await withAuthConnection(async client => {
      // shortcut: hashed rate buckets await cleanup with the scheduled worker.
      const limit = await client.query("select app_private.reserve_verification_request($1,$2) as allowed", [tokenHash(email), tokenHash(clientIp(request))]);
      if (!limit.rows[0].allowed) return failure(429, "RATE_LIMITED", "Too many requests. Try again later.");
      const user = await client.query("select user_id from app_private.users where email=$1", [email]);
      if (user.rows[0]) await client.query("select app_private.queue_email_verification($1,$2,$3)", [user.rows[0].user_id, tokenId, hash]);
      return accepted();
    });
  } catch { return unavailable(); }
}

export async function verifyEmail(request: Request): Promise<Response> {
  try {
    if (!sameOrigin(request.headers.get("origin"), originFor("Customer"))) return denied();
    let body: Record<string, unknown>;
    try { body = await readBody(request); } catch { return malformed(); }
    if (typeof body.token !== "string" || !/^[a-f0-9]{64}$/.test(body.token)) return invalid();
    const result = await withAuthConnection(client => client.query("select app_private.confirm_email_verification($1) as verified", [tokenHash(body.token as string)]));
    return result.rows[0].verified
      ? Response.json({ message: "Email verified. You can sign in." }, { headers })
      : failure(409, "INVALID_TOKEN", "This link is invalid or expired. Request a new verification email.");
  } catch { return unavailable(); }
}
