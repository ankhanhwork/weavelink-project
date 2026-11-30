"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

// Owner decision 2026-11-29: a verified email goes straight to sign-in (S05) with the address filled and a short notice.
export const VERIFIED_EMAIL_KEY = "weavelink-verified-email";
function continueToSignIn(email: unknown) {
  try { sessionStorage.setItem(VERIFIED_EMAIL_KEY, typeof email === "string" ? email : ""); } catch { /* storage blocked: the notice is skipped */ }
  window.location.assign("/login?verified=1");
}

export function AuthCallback() {
  const [message, setMessage] = useState("Checking your verification link…");

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = params.get("access_token");
    const type = params.get("type");
    window.history.replaceState(null, "", window.location.pathname);
    if (!accessToken || type !== "signup") {
      setMessage("This verification link is invalid or expired. Enter the 6-digit code from the email or request another email.");
      return;
    }
    void fetch("/api/auth/verify-email", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ access_token: accessToken }),
    }).then(async response => {
      const body = await response.json();
      if (response.ok) return continueToSignIn(body.email);
      setMessage(body.error?.message ?? "Unable to verify this email.");
    }).catch(() => setMessage("Email verification is temporarily unavailable. Try again later."));
  }, []);

  return <main><p className="eyebrow">WEAVELINK · STOREFRONT</p><h1>Verify your email</h1>
    <p aria-live="polite">{message}</p><p><a href="/verify-email">Enter a 6-digit code instead</a></p>
  </main>;
}

/** A2: the verification email also carries a 6-digit code equivalent to its link. */
export function VerifyCodeForm({ initialEmail = "", lockedEmail = false }: { initialEmail?: string; lockedEmail?: boolean }) {
  const [email, setEmail] = useState(initialEmail), [pending, setPending] = useState(false), [message, setMessage] = useState(""), [failed, setFailed] = useState(false);
  useEffect(() => setEmail(initialEmail), [initialEmail]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setMessage(""); setFailed(false);
    const form = event.currentTarget, code = String(new FormData(form).get("code") ?? "").trim();
    try {
      const response = await fetch("/api/auth/verify-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, code }) });
      const body = await response.json();
      if (response.ok) return continueToSignIn(body.email ?? email);
      setMessage(body.error?.message ?? "Unable to verify this code."); setFailed(true);
    } catch { setMessage("Email verification is temporarily unavailable. Try again later."); setFailed(true); }
    finally { const input = form.elements.namedItem("code"); if (input instanceof HTMLInputElement) input.value = ""; setPending(false); }
  }
  // QA #5/#7: when the page already shows the email, keep one email on screen and show failures in red like /login.
  return <form className="auth-form" onSubmit={submit}><fieldset disabled={pending}>
    {!lockedEmail && <><label htmlFor="verify-email">Email</label><input id="verify-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} required /></>}
    <label htmlFor="verify-code">6-digit code</label><input id="verify-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
    <button>{pending ? "Verifying…" : "Verify email"}</button></fieldset>
    {failed ? <p className="auth-error" role="alert">{message}</p> : <p aria-live="polite">{message}</p>}
  </form>;
}
