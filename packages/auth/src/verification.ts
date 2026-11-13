import "server-only";
import { createHmac } from "node:crypto";

// MFG-03 BR-003: a random UUID + secret PRF lets a resend or retry rebuild the token without storing it.
export function invitationToken(invitationId: string): string {
  const key = process.env.AUTH_TOKEN_DERIVATION_KEY;
  if (!key || !/^[a-f0-9]{64}$/.test(key)) throw new Error("Token delivery key is not configured");
  return createHmac("sha256", Buffer.from(key,"hex")).update(`StaffInvitation:Staff:${invitationId}`).digest("hex");
}

export function validateRegistration(input: Record<string,unknown>): { full_name: string; email: string; password: string } {
  if (typeof input.full_name!=="string" || typeof input.email!=="string" || typeof input.password!=="string"
    || typeof input.confirmation!=="string") throw new Error("Missing registration fields");
  const full_name=input.full_name.trim();
  const email=input.email.trim().toLowerCase();
  if ([...full_name].length<1 || [...full_name].length>100 || email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || [...input.password].length<12 || [...input.password].length>128 || input.password!==input.confirmation) {
    throw new Error("Invalid registration fields");
  }
  return { full_name,email,password: input.password };
}
