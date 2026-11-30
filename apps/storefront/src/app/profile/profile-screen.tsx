"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Breadcrumbs } from "../breadcrumbs";
import { notifySessionChange } from "@weavelink/auth/session-change";

// S11 My info / S12 Change password for Customers; the API is the shared MFG-02 own-profile handler.
type Profile = { full_name: string; email: string; pending_email: string | null; roles: string[]; version: string };

export function ProfileScreen({ changePassword = false }: { changePassword?: boolean }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const route = changePassword ? "/profile/change-password" : "/profile";
  const toLogin = () => window.location.assign("/login?return_to=" + encodeURIComponent(route));

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("password") === "changed") {
      setMessage("Password changed. Other sessions have been signed out.");
      window.history.replaceState(null, "", route);
    }
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [route]);

  async function load(signal?: AbortSignal) {
    try {
      const response = await fetch("/api/auth/profile", { cache: "no-store", signal });
      if (response.status === 401) return toLogin();
      if (!response.ok) throw new Error();
      const value: Profile = await response.json();
      setProfile(value);
      setName(value.full_name);
    } catch {
      if (!signal?.aborted) setError("Your information could not be loaded. Try again.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>, action: "name" | "password") {
    event.preventDefault();
    if (!profile || busy) return;
    const form = event.currentTarget;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/auth/profile", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, expected_version: profile.version, ...Object.fromEntries(new FormData(form)) }),
      });
      const body = await response.json();
      if (response.status === 401) return toLogin();
      if (!response.ok) {
        setError(body.error.code === "INVALID_INPUT" && action === "password" ? "Check the passwords: the new one needs 12–128 characters, must differ from the current one and match the confirmation." : body.error.message);
        if (body.error.code === "VERSION_CONFLICT") await load();
        return;
      }
      if (action === "password") { window.location.assign("/profile?password=changed"); return; }
      setMessage(body.message);
      await load();
    } catch {
      setError("The change could not be confirmed. Reload this page before trying again.");
    } finally {
      for (const input of form.querySelectorAll<HTMLInputElement>('input[type="password"]')) input.value = "";
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" }), body = await response.json();
      if (response.ok) { notifySessionChange(); window.location.assign(body.return_to); return; }
      setError("Sign-out did not complete. Please try again.");
    } catch { setError("Sign-out did not complete. Please try again."); }
    setBusy(false);
  }

  return <main className="orders-page profile-page">
    <Breadcrumbs trail={changePassword ? [["My info", "/profile"], ["Change password"]] : [["My info"]]}/>
    <div className="orders-heading"><span/><h1>{changePassword ? "Change password" : "My info"}</h1><p>{changePassword ? "Other signed-in devices are signed out after the change." : "Your account details at Dony."}</p></div>
    {loading && <p role="status">Loading your information…</p>}
    {error && <p role="alert" className="profile-error">{error}</p>}
    {message && <p role="status" className="profile-notice">{message}</p>}
    {!loading && !profile && <button className="order-primary" type="button" onClick={() => { setLoading(true); setError(""); void load(); }}>Try again</button>}
    {profile && (changePassword
      ? <form className="order-card profile-card" onSubmit={event => void submit(event, "password")}>
        <label>Current password<input name="current_password" type="password" autoComplete="current-password" required/></label>
        <label>New password (12–128 characters)<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label>
        <label>Confirm new password<input name="confirmation" type="password" autoComplete="new-password" required/></label>
        <div className="profile-actions"><Link className="order-secondary" href="/profile">Cancel</Link><button className="order-primary" disabled={busy}>{busy ? "Saving…" : "Change password"}</button></div>
      </form>
      : <div className="profile-grid">
        <section className="order-card profile-card" aria-labelledby="profile-details">
          <h2 id="profile-details">Account details</h2>
          <dl className="profile-facts">
            <div><dt>Email</dt><dd>{profile.email}</dd></div>
            {profile.pending_email && <div><dt>Pending email</dt><dd>{profile.pending_email}</dd></div>}
            <div><dt>Account type</dt><dd>{profile.roles.join(", ")}</dd></div>
          </dl>
          <form onSubmit={event => void submit(event, "name")}>
            <label>Full name<input name="full_name" autoComplete="name" maxLength={100} required value={name} onChange={event => setName(event.target.value)}/></label>
            <div className="profile-actions"><button className="order-primary" disabled={busy || name.trim() === profile.full_name}>{busy ? "Saving…" : "Save name"}</button></div>
          </form>
        </section>
        <section className="order-card profile-card" aria-labelledby="profile-security">
          <h2 id="profile-security">Security</h2>
          <p className="order-muted">Your full name is also the name you type when signing a contract.</p>
          <div className="profile-actions profile-stack"><Link className="order-secondary" href="/profile/change-password">Change password</Link><button type="button" className="order-secondary" disabled={busy} onClick={signOut}>Sign out</button></div>
        </section>
      </div>)}
  </main>;
}
