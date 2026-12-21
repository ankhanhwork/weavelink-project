import "server-only";

type AuthUser = { id: string; email: string; email_confirmed_at: string | null; recovery_sent_at: string | null };
export type SupabaseLogin = { user: AuthUser; accessToken: string };
export class SupabaseRateLimitError extends Error {}
export class SupabaseAuthError extends Error {
  readonly status: number;
  constructor(status: number) { super("Supabase Auth request rejected"); this.status = status; }
}

function config(requireSecret = false) {
  const origin = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const secretKey = process.env.SUPABASE_AUTH_SECRET_KEY;
  if (!origin || !publishableKey || (requireSecret && !secretKey)) throw new Error("Supabase Auth is not configured");
  const url = new URL(origin);
  const local = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url.origin !== origin || (!local && (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")))) throw new Error("Invalid Supabase Auth origin");
  return { origin, publishableKey, secretKey };
}

async function call(path: string, key: string, body?: object, accessToken?: string, method = "POST") {
  const { origin } = config();
  const response = await fetch(`${origin}/auth/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${accessToken ?? key}`,
      "Content-Type": "application/json",
      "User-Agent": "WeaveLink-auth/server",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 429) throw new SupabaseRateLimitError("Supabase Auth rate limit reached");
  return response;
}

function authUser(value: unknown, expectedEmail?: string): AuthUser {
  if (!value || typeof value !== "object") throw new Error("Invalid Supabase Auth response");
  const user = value as Record<string, unknown>;
  const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
  if (typeof user.id !== "string" || !/^[a-f0-9-]{36}$/i.test(user.id) || !email || (expectedEmail && email !== expectedEmail)) {
    throw new Error("Supabase Auth identity did not match the request");
  }
  const text = (key: string) => typeof user[key] === "string" ? user[key] as string : null;
  return { id: user.id, email, email_confirmed_at: text("email_confirmed_at"), recovery_sent_at: text("recovery_sent_at") };
}

function redirectParam(url: string, separator = "?") { return `${separator}redirect_to=${encodeURIComponent(url)}`; }

/** Correct password, but the email was never confirmed (Supabase answers this only after checking the password). */
export class SupabaseEmailUnconfirmed extends Error {}

export async function signInSupabase(email: string, password: string): Promise<SupabaseLogin | null> {
  const { publishableKey } = config();
  const response = await call("token?grant_type=password", publishableKey, { email, password });
  if (response.status === 400 || response.status === 401) {
    const failure = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (failure.error_code === "email_not_confirmed") throw new SupabaseEmailUnconfirmed();
    return null;
  }
  if (!response.ok) throw new Error("Supabase Auth sign-in unavailable");
  const result = await response.json() as Record<string, unknown>;
  if (typeof result.access_token !== "string") throw new Error("Invalid Supabase Auth session response");
  return { user: authUser(result.user, email), accessToken: result.access_token };
}

export async function signUpSupabase(email: string, password: string, fullName: string, redirectTo: string) {
  const { publishableKey } = config();
  const response = await call(`signup${redirectParam(redirectTo)}`, publishableKey, { email, password, data: { full_name: fullName } });
  if (!response.ok) {
    if ([400, 422].includes(response.status)) return null;
    throw new Error("Supabase Auth sign-up unavailable");
  }
  const result = await response.json() as Record<string, unknown>;
  // With email confirmation on, Supabase returns the user object itself (no session wrapper).
  const raw = (result.user ?? result) as Record<string, unknown>;
  const user = authUser(raw, email);
  const identities = Array.isArray(raw.identities) ? raw.identities as unknown[] : [];
  return { user, created: identities.length > 0 };
}

export async function resendSupabaseSignup(email: string, redirectTo: string): Promise<void> {
  const { publishableKey } = config();
  const response = await call(`resend?type=signup${redirectParam(redirectTo, "&")}`, publishableKey, { email });
  if (!response.ok) throw new Error("Supabase Auth resend unavailable");
}

export async function recoverSupabase(email: string, redirectTo: string): Promise<void> {
  const { publishableKey } = config();
  const response = await call(`recover${redirectParam(redirectTo)}`, publishableKey, { email });
  if (!response.ok) throw new Error("Supabase Auth recovery unavailable");
}

export async function getSupabaseUser(accessToken: string): Promise<AuthUser | null> {
  const { publishableKey } = config();
  const response = await call("user", publishableKey, undefined, accessToken, "GET");
  if ([400, 401, 403].includes(response.status)) return null;
  if (!response.ok) throw new Error("Supabase Auth token validation unavailable");
  const result = await response.json() as Record<string, unknown>;
  return authUser(result);
}

export async function updateSupabasePassword(accessToken: string, password: string): Promise<void> {
  const { publishableKey } = config();
  const response = await call("user", publishableKey, { password }, accessToken, "PUT");
  if (!response.ok) throw new SupabaseAuthError(response.status);
}

export async function requestSupabaseEmailChange(accessToken: string, email: string, redirectTo: string): Promise<void> {
  const { publishableKey } = config();
  const response = await call(`user${redirectParam(redirectTo)}`, publishableKey, { email }, accessToken, "PUT");
  if (!response.ok) throw new SupabaseAuthError(response.status);
}

/** Exchanges an emailed 6-digit code for a short-lived Supabase session (A2: code is equivalent to the link). */
export async function verifySupabaseOtp(email: string, token: string, type: "email" | "recovery" | "invite"): Promise<SupabaseLogin | null> {
  const { publishableKey } = config();
  const response = await call("verify", publishableKey, { type, email, token });
  if ([400, 401, 403, 404, 422].includes(response.status)) return null;
  if (!response.ok) throw new Error("Supabase Auth code verification unavailable");
  const result = await response.json() as Record<string, unknown>;
  if (typeof result.access_token !== "string") throw new Error("Invalid Supabase Auth session response");
  return { user: authUser(result.user, email), accessToken: result.access_token };
}

/** Re-authentication for sensitive actions: the password must belong to the linked Supabase identity. */
export async function confirmSupabasePassword(authUserId: string | null, email: string, password: string): Promise<boolean> {
  if (!authUserId || !password) return false;
  const auth = await signInSupabase(email, password);
  if (!auth) return false;
  await signOutSupabase(auth.accessToken).catch(() => {});
  return auth.user.id === authUserId;
}

/** Sends the staff invitation email through Supabase SMTP; an existing identity gets a sign-in code email instead. */
export async function sendSupabaseInvitation(email: string, redirectTo: string, linkedIdentity = false): Promise<AuthUser | null> {
  const { publishableKey, secretKey } = config(!linkedIdentity);
  if (!linkedIdentity) {
    const invited = await call(`invite${redirectParam(redirectTo)}`, secretKey!, { email });
    if (invited.ok) return authUser(await invited.json(), email);
    if (![409, 422].includes(invited.status)) throw new Error("Supabase Auth invitation unavailable");
  }
  const otp = await call(`otp${redirectParam(redirectTo)}`, publishableKey, { email, create_user: false });
  if (!otp.ok) throw new Error("Supabase Auth invitation unavailable");
  return null;
}

export async function signOutSupabase(accessToken: string, scope: "local" | "global" = "local"): Promise<void> {
  const { publishableKey } = config();
  const response = await call(`logout?scope=${scope}`, publishableKey, {}, accessToken);
  if (!response.ok) throw new Error("Supabase Auth session cleanup failed");
}
