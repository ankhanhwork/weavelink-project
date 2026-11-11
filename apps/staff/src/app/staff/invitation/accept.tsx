"use client";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Invitation = { email: string; full_name: string; role: string; has_password: boolean };
const roleLabel: Record<string, string> = { Sales: "Sales", SalesAdmin: "Sales Admin", SystemAdmin: "System Admin" };
const post = (body: Record<string, string>) => fetch("/api/staff/invitation", { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

// S08 invitation acceptance: the token stays in the URL fragment, so it never reaches server logs or referrers.
export function AcceptInvitation() {
  const [token, setToken] = useState(""), [invite, setInvite] = useState<Invitation | null>(null), [error, setError] = useState(""), [fields, setFields] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false);
  useEffect(() => {
    const value = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
    history.replaceState(null, "", window.location.pathname);
    setToken(value);
    if (!/^[a-f0-9]{64}$/.test(value)) { setError("This invitation link is incomplete. Open the link from your invitation email again."); return; }
    post({ token: value, action: "lookup" }).then(async r => { const b = await r.json(); if (!r.ok) throw new Error(b.error?.message); setInvite(b); }).catch(e => setError(e.message || "This invitation cannot be opened."));
  }, []);
  async function accept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true); setError(""); setFields({});
    try {
      const r = await post({ token, action: "accept", ...data }), b = await r.json();
      if (!r.ok) { setFields(b.error?.field_errors ?? {}); throw new Error(b.error?.message); }
      window.location.assign(b.return_to);
    } catch (e) { setError(e instanceof Error && e.message ? e.message : "The invitation could not be accepted."); } finally { setBusy(false); }
  }
  if (!invite) return <p role={error ? "alert" : "status"}>{error || "Checking your invitation…"}</p>;
  return <form className="auth-form" onSubmit={accept}>
    <p>{invite.full_name} ({invite.email}) is invited as <strong>{roleLabel[invite.role] ?? invite.role}</strong>.</p>
    {invite.has_password ? <>
      <p>This email already has a Dony account. Enter its current password to add Staff Portal access.</p>
      <label htmlFor="password">Current password</label><input id="password" name="password" type="password" autoComplete="current-password" required maxLength={128} aria-describedby="err-password" />
      {fields.password && <small id="err-password" className="field-error">{fields.password}</small>}
    </> : <>
      <label htmlFor="password">Create a password</label><input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} aria-describedby="err-password" />
      {fields.password && <small id="err-password" className="field-error">{fields.password}</small>}
      <label htmlFor="confirmation">Confirm password</label><input id="confirmation" name="confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} aria-describedby="err-confirmation" />
      {fields.confirmation && <small id="err-confirmation" className="field-error">{fields.confirmation}</small>}
    </>}
    {error && <p role="alert">{error}</p>}
    <button disabled={busy}>{busy ? "Accepting…" : "Accept and continue to sign in"}</button>
  </form>;
}
