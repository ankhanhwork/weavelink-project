"use client";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Invitation = { email: string; full_name: string; role: string; roles?: string[]; has_password: boolean };
const roleLabel: Record<string, string> = { Sales: "Sales", SalesAdmin: "Sales Admin", SystemAdmin: "System Admin" };
const post = (body: Record<string, string>) => fetch("/api/staff/invitation", { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

// S08 invitation acceptance: the email link adds a Supabase session in the fragment; without it the invitee types the emailed 6-digit code.
export function AcceptInvitation() {
  const [token, setToken] = useState(""), [accessToken, setAccessToken] = useState(""), [invite, setInvite] = useState<Invitation | null>(null), [error, setError] = useState(""), [fields, setFields] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false);
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("token") ?? "", hash = new URLSearchParams(window.location.hash.slice(1));
    history.replaceState(null, "", window.location.pathname);
    setToken(value);
    if (hash.get("access_token")) setAccessToken(hash.get("access_token")!);
    if (!/^[a-f0-9]{64}$/.test(value)) { setError("This invitation link is incomplete. Open the link from your invitation email again."); return; }
    post({ token: value, action: "lookup" }).then(async r => { const b = await r.json(); if (!r.ok) throw new Error(b.error?.message); setInvite(b); }).catch(e => setError(e.message || "This invitation cannot be opened."));
  }, []);
  async function accept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true); setError(""); setFields({});
    try {
      const r = await post({ token, action: "accept", ...data, ...(accessToken ? { access_token: accessToken } : {}) }), b = await r.json();
      if (!r.ok) { setFields(b.error?.field_errors ?? {}); throw new Error(b.error?.message); }
      window.location.assign(b.return_to);
    } catch (e) { setError(e instanceof Error && e.message ? e.message : "The invitation could not be accepted."); } finally { setBusy(false); }
  }
  if (!invite) return <p role={error ? "alert" : "status"}>{error || "Checking your invitation…"}</p>;
  return <form className="auth-form" onSubmit={accept}>
    <p>{invite.full_name} ({invite.email}) is invited as <strong>{(invite.roles ?? [invite.role]).map(role => roleLabel[role] ?? role).join(", ")}</strong>.</p>
    {!accessToken && <>
      <label htmlFor="code">6-digit code from the invitation email</label><input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required aria-describedby="err-code" />
      {fields.code && <small id="err-code" className="field-error">{fields.code}</small>}
    </>}
    {invite.has_password ? <p>This email already has a Dony account. Confirming this invitation adds Staff Portal access; keep using your current password.</p> : <>
      <label htmlFor="password">Create a password</label><input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} aria-describedby="err-password" />
      {fields.password && <small id="err-password" className="field-error">{fields.password}</small>}
      <label htmlFor="confirmation">Confirm password</label><input id="confirmation" name="confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} aria-describedby="err-confirmation" />
      {fields.confirmation && <small id="err-confirmation" className="field-error">{fields.confirmation}</small>}
    </>}
    {error && <p role="alert">{error}</p>}
    <button disabled={busy}>{busy ? "Accepting…" : "Accept and continue to sign in"}</button>
  </form>;
}
