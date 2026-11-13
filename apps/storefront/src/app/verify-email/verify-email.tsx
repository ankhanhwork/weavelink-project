"use client";
import { VerifyCodeForm } from "@weavelink/auth/auth-callback";

// Supabase Auth email: the link opens /auth/callback; this page accepts the equivalent 6-digit code.
export function VerifyEmail() {
  return <><p>Enter the 6-digit code from your verification email. The code and link expire after 24 hours.</p><VerifyCodeForm /></>;
}
