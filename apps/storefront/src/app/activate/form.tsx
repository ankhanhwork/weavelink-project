"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { PasswordInput } from "@weavelink/auth/password-input";

export function ActivateForm() {
  const [token, setToken] = useState(""), [ready, setReady] = useState(false), [pending, setPending] = useState(false), [error, setError] = useState("");
  useEffect(() => {
    const value = new URLSearchParams(window.location.hash.slice(1)).get("access_token");
    window.history.replaceState(null, "", window.location.pathname);
    if (value) setToken(value);
    setReady(true);
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    if (data.password !== data.confirmation) { setError("The two passwords do not match."); return; }
    setPending(true);
    try {
      const response = await fetch("/api/auth/activate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(token ? { ...data, access_token: token } : data) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message);
      try { sessionStorage.setItem("weavelink-verified-email", body.email); } catch { /* storage blocked: the notice is skipped */ }
      window.location.assign("/login?verified=1");
    } catch (e) { setError(e instanceof Error && e.message ? e.message : "Activation is temporarily unavailable. Try again later."); setPending(false); }
  }
  if (!ready) return <p role="status">Loading…</p>;
  return <form className="auth-form" onSubmit={submit}><fieldset disabled={pending}>
    {!token && <><label htmlFor="activate-email">Email</label><input id="activate-email" name="email" type="email" maxLength={254} required />
      <label htmlFor="activate-code">6-digit code</label><input id="activate-code" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required /></>}
    <label htmlFor="activate-password">New password (at least 12 characters)</label><PasswordInput id="activate-password" name="password" autoComplete="new-password" minLength={12} maxLength={128} required />
    <label htmlFor="activate-confirmation">Repeat the password</label><PasswordInput id="activate-confirmation" name="confirmation" autoComplete="new-password" minLength={12} maxLength={128} required />
    <button>{pending ? "Saving…" : "Activate account"}</button></fieldset>
    {error && <p className="auth-error" role="alert">{error}</p>}
  </form>;
}
