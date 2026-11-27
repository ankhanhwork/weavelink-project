"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Portal = "Customer" | "Staff";
const paths = (portal: Portal) => portal === "Customer"
  ? { recover: "/api/auth/recover", reset: "/api/auth/reset-password", back: "/login" }
  : { recover: "/api/auth/recover", reset: "/api/auth/reset-password", back: "/staff/login" };

export function ForgotPasswordForm({ portal }: { portal: Portal }) {
  const [pending, setPending] = useState(false), [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setMessage("");
    try {
      const data = new FormData(event.currentTarget);
      const response = await fetch(paths(portal).recover, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: data.get("email") }) });
      const body = await response.json(); setMessage(response.ok ? body.message : body.error?.message ?? "Unable to request a reset link.");
    } catch { setMessage("Password recovery is temporarily unavailable. Try again later."); }
    finally { setPending(false); }
  }
  return <form className="auth-form" onSubmit={submit}><fieldset disabled={pending}>
    <label htmlFor={`${portal}-recovery-email`}>{portal === "Staff" ? "Work email" : "Email"}</label>
    <input id={`${portal}-recovery-email`} name="email" type="email" autoComplete="email" maxLength={254} placeholder={portal === "Staff" ? "name@dony.vn" : "you@example.com"} required />
    <button>{pending ? "Sending…" : "Send reset email"}</button></fieldset><p aria-live="polite">{message}</p>
  </form>;
}

export function ResetPasswordForm({ portal }: { portal: Portal }) {
  const [link, setLink] = useState<{ access_token: string; state: string } | null>(null), [message, setMessage] = useState("Checking your reset link…");
  const [pending, setPending] = useState(false), [ready, setReady] = useState(false), [complete, setComplete] = useState(false), [failed, setFailed] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get("access_token");
    const state = new URLSearchParams(window.location.search).get("state");
    const valid = token && state && params.get("type") === "recovery";
    window.history.replaceState(null, "", window.location.pathname);
    if (valid) setLink({ access_token: token, state });
    setReady(true);
    setMessage(valid ? "" : "Enter the email and 6-digit code from your reset email.");
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, data = new FormData(form);
    // S07 #5: say plainly when the confirmation differs; the server still enforces it.
    if (data.get("password") !== data.get("confirmation")) { setMessage("The two passwords do not match."); setFailed(true); return; }
    setPending(true); setMessage(""); setFailed(false);
    try {
      const response = await fetch(paths(portal).reset, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(link ?? { email: data.get("email"), code: String(data.get("code") ?? "").trim() }), password: data.get("password"), confirmation: data.get("confirmation") }) });
      const body = await response.json(); setMessage(response.ok ? body.message : body.error?.message ?? "Unable to update your password."); setComplete(response.ok); setFailed(!response.ok);
    } catch { setMessage("Password reset is temporarily unavailable. Try again later."); setFailed(true); }
    finally {
      for (const name of ["password", "confirmation", "code"]) { const input = form.elements.namedItem(name); if (input instanceof HTMLInputElement) input.value = ""; }
      setPending(false);
    }
  }
  return <><form className="auth-form" onSubmit={submit}><fieldset disabled={!ready || pending || complete}>
    {ready && !link && <>
      <label htmlFor={`${portal}-reset-email`}>{portal === "Staff" ? "Work email" : "Email"}</label><input id={`${portal}-reset-email`} name="email" type="email" autoComplete="email" maxLength={254} required />
      <label htmlFor={`${portal}-reset-code`}>6-digit code</label><input id={`${portal}-reset-code`} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
    </>}
    <label htmlFor={`${portal}-new-password`}>New password</label><input id={`${portal}-new-password`} name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} placeholder="Enter new password" required />
    <p className="auth-password-hint">12–128 characters. Spaces allowed.</p>
    <label htmlFor={`${portal}-confirm-password`}>Confirm new password</label><input id={`${portal}-confirm-password`} name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={128} placeholder="Re-enter new password" required />
    <button>{pending ? "Updating…" : "Update password"}</button></fieldset>{failed ? <p className="auth-error" role="alert">{message}</p> : <p aria-live="polite">{message}</p>}
  </form>{complete && <p><a href={paths(portal).back}>Return to sign in</a></p>}
  {!complete && <p><a href={portal === "Customer" ? "/forgot-password" : "/staff/forgot-password"}>Request a new link</a></p>}</>;
}
