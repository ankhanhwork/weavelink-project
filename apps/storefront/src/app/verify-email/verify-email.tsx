"use client";
import { VerifyCodeForm } from "@weavelink/auth/auth-callback";
import { ResendForm } from "@weavelink/auth/resend-form";

// Supabase Auth email: the link opens /auth/callback; this page accepts the equivalent 6-digit code.
// QA #7: an expired code can be replaced here without going back to sign-up.
export function VerifyEmail() {
  return <><p>Enter the 6-digit code from your verification email. The code and link expire after 24 hours.</p><VerifyCodeForm />
    <p className="auth-resend-intro">Didn&apos;t get a code, or did it expire?</p><ResendForm label="Resend verification code" /></>;
}
