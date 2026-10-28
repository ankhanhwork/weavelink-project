import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

export type Portal = "Customer" | "Staff";
const prefix = "scrypt$32768$8$3$";
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(password, salt, 64, options,
    (error, key) => error ? reject(error) : resolve(key)));
}

export async function hashPassword(password: string): Promise<string> {
  if ([...password].length < 12 || [...password].length > 128) throw new Error("Password length must be 12–128 characters");
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${prefix}${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const match = stored?.match(/^scrypt\$32768\$8\$3\$([a-f0-9]{32})\$([a-f0-9]{128})$/);
  // Unknown and legacy synthetic hashes still perform the same expensive KDF.
  const salt = match ? Buffer.from(match[1], "hex") : Buffer.alloc(16);
  const expected = match ? Buffer.from(match[2], "hex") : Buffer.alloc(64);
  const actual = await derive(password, salt);
  return timingSafeEqual(expected, actual) && !!match;
}

export function tokenHash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

const cookieName = (portal: Portal) => `__Host-weavelink_${portal.toLowerCase()}`;

export function sessionCookie(portal: Portal, token: string): string {
  return `${cookieName(portal)}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${token ? 86400 : 0}`;
}

export function readSessionToken(header: string | null, portal: Portal): string | null {
  const matches = (header ?? "").split(";").map(part => part.trim()).filter(part => part.startsWith(`${cookieName(portal)}=`));
  if (matches.length !== 1) return null;
  const token = matches[0].slice(cookieName(portal).length + 1);
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}

export function safeReturnTo(value: unknown, portal: Portal): string {
  const paths = portal === "Customer" ? ["/", "/catalog", "/orders", "/designs"] : ["/admin/orders", "/admin/products", "/admin/pipeline", "/consultant/pipeline", "/system/configuration"];
  return typeof value === "string" && paths.includes(value) ? value : paths[portal === "Customer" ? 1 : 0];
}

export function sameOrigin(value: string | null, expected: string): boolean {
  return value === expected;
}
