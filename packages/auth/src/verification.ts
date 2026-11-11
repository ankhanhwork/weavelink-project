import "server-only";
import { createHmac } from "node:crypto";

export function verificationToken(tokenId: string): string {
  const key = process.env.AUTH_TOKEN_DERIVATION_KEY;
  if (!key || !/^[a-f0-9]{64}$/.test(key)) throw new Error("Token delivery key is not configured");
  // Random UUID + secret PRF lets mail retries reconstruct a token without persisting it.
  return createHmac("sha256", Buffer.from(key,"hex")).update(`EmailVerification:Customer:${tokenId}`).digest("hex");
}

// MFG-03 BR-003: the invitation token is derived the same way, so a resend or retry never stores the raw token.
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
