"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

type Profile = { full_name: string; email: string; pending_email: string | null; role: string; roles?: string[]; version: string };
type Action = "name" | "email" | "password";
const roleNames: Record<string, string> = { Sales: "Sales", SalesAdmin: "Sales Admin", SystemAdmin: "System Admin" };

export function ProfileScreen({ changePassword = false }: { changePassword?: boolean }) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const route = changePassword ? "/profile/change-password" : "/profile";
  const login = "/staff/login?return_to=" + encodeURIComponent(route);

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    if (fragment.has("access_token") || fragment.has("error_code")) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      if (fragment.has("error_code")) setError("The confirmation link could not be used. Request a new email change.");
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get("password") === "changed") {
      setMessage("Password changed. Other sessions have been signed out.");
      window.history.replaceState(null, "", route);
    }
    const controller = new AbortController();
    void loadProfile(controller.signal);
    return () => controller.abort();
  }, [route]);

  async function loadProfile(signal?: AbortSignal) {
    try {
      const response = await fetch("/api/auth/profile", { cache: "no-store", signal });
      if (response.status === 401) { router.replace(login); return; }
      if (!response.ok) throw new Error();
      const value: Profile = await response.json();
      setProfile(value);
      setName(value.full_name);
    } catch {
      if (!signal?.aborted) setError("Your profile could not be loaded. Try again.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>, action: Action) {
    event.preventDefault();
    if (!profile || busy) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/auth/profile", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, expected_version: profile.version, ...values }),
      });
      const body = await response.json();
      if (response.status === 401) { router.replace(login); return; }
      if (!response.ok) {
        setError(body.error.message);
        if (body.error.code === "VERSION_CONFLICT") await loadProfile();
        return;
      }
      if (action === "password") { router.replace("/profile?password=changed"); return; }
      if (action === "email") form.reset();
      setMessage(body.message);
      await loadProfile();
    } catch {
      setError("The change could not be confirmed. Reload your profile before trying again.");
    } finally {
      for (const input of form.querySelectorAll<HTMLInputElement>('input[type="password"]')) input.value = "";
      setBusy(false);
    }
  }

  return <main className="admin-products staff-accounts staff-profile">
    <header className="admin-intro">
      {changePassword && <p className="admin-eyebrow"><Link href="/profile">My profile</Link> / Security</p>}
      <h1>{changePassword ? "Change password" : "My profile"}</h1>
    </header>
    {loading && <p role="status">Loading your profile…</p>}
    {error && <p role="alert" className="staff-accounts-error">{error}</p>}
    {message && <p role="status" className="staff-accounts-notice">{message}</p>}
    {!loading && !profile && <button className="staff-accounts-primary" type="button" onClick={() => { setLoading(true); setError(""); void loadProfile(); }}>Try again</button>}
      {profile && (changePassword
        ? <form className="staff-accounts-card staff-password-card" onSubmit={event => void submit(event, "password")}>
          <label>Current password
            <input name="current_password" type="password" autoComplete="current-password" required />
          </label>
          <label>New password (12–128 characters)
            <input name="password" type="password" autoComplete="new-password" required />
          </label>
          <label>Confirm new password
            <input name="confirmation" type="password" autoComplete="new-password" required />
          </label>
          <div className="staff-accounts-actions">
            <Link className="staff-order-outline" href="/profile">Cancel</Link>
            <button className="staff-accounts-primary" disabled={busy}>Change password</button>
          </div>
        </form>
        : <div className="staff-profile-grid">
          <section className="staff-accounts-card" aria-labelledby="profile-details">
            <h2 id="profile-details">Account details</h2>
            <dl>
              <div>
                <dt>Roles</dt>
                <dd className="staff-profile-roles">{(profile.roles ?? [profile.role]).map(role => (
                  <span key={role} className="staff-accounts-status">{roleNames[role] ?? role}</span>
                ))}</dd>
              </div>
              <div><dt>Current email</dt><dd>{profile.email}</dd></div>
              {profile.pending_email && <div><dt>Pending email verification</dt><dd>{profile.pending_email}</dd></div>}
            </dl>
            <form onSubmit={event => void submit(event, "name")}>
              <label>Full name
                <input name="full_name" autoComplete="name" required value={name} onChange={event => setName(event.target.value)} />
              </label>
              <div className="staff-accounts-actions">
                <button className="staff-accounts-primary" disabled={busy}>Save name</button>
              </div>
            </form>
          </section>
          <section className="staff-accounts-card" aria-labelledby="profile-security">
            <h2 id="profile-security">Email and password</h2>
            <form onSubmit={event => void submit(event, "email")}>
              <label>New email address
                <input name="email" type="email" autoComplete="off" maxLength={254} required />
              </label>
              <label>Current password
                <input name="current_password" type="password" autoComplete="current-password" required />
              </label>
              <div className="staff-accounts-actions">
                <button className="staff-accounts-primary" disabled={busy}>Send confirmation</button>
              </div>
            </form>
            <div className="staff-profile-password-link">
              <Link className="staff-order-outline" href="/profile/change-password">Change password</Link>
            </div>
          </section>
        </div>)}
  </main>;
}
