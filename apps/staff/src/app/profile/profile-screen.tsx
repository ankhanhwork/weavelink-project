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

  return <main>
    <section className="login-card" aria-labelledby="profile-title">
      <h1 id="profile-title">{changePassword ? "Change password" : "My profile"}</h1>
      {loading && <p role="status">Loading your profile…</p>}
      {error && <p role="alert" className="auth-error">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!loading && !profile && <button type="button" onClick={() => { setLoading(true); setError(""); void loadProfile(); }}>Try again</button>}
      {profile && (changePassword
        ? <form className="auth-form" onSubmit={event => void submit(event, "password")}>
          <label htmlFor="current-password">Current password</label>
          <input id="current-password" name="current_password" type="password" autoComplete="current-password" required />
          <label htmlFor="new-password">New password (12–128 characters)</label>
          <input id="new-password" name="password" type="password" autoComplete="new-password" required />
          <label htmlFor="confirm-password">Confirm new password</label>
          <input id="confirm-password" name="confirmation" type="password" autoComplete="new-password" required />
          <button disabled={busy}>Change password</button>
          <Link href="/profile">Cancel</Link>
        </form>
        : <>
          <dl>
            <dt>Roles</dt><dd>{(profile.roles ?? [profile.role]).map(role => roleNames[role] ?? role).join(", ")}</dd>
            <dt>Current email</dt><dd>{profile.email}</dd>
            {profile.pending_email && <><dt>Pending email</dt><dd>{profile.pending_email}</dd></>}
          </dl>
          <form className="auth-form" onSubmit={event => void submit(event, "name")}>
            <label htmlFor="full-name">Full name</label>
            <input id="full-name" name="full_name" autoComplete="name" required value={name} onChange={event => setName(event.target.value)} />
            <button disabled={busy}>Save name</button>
          </form>
          <h2>Change email</h2>
          <form className="auth-form" onSubmit={event => void submit(event, "email")}>
            <label htmlFor="new-email">New email address</label>
            <input id="new-email" name="email" type="email" autoComplete="email" maxLength={254} required />
            <label htmlFor="current-password">Current password</label>
            <input id="current-password" name="current_password" type="password" autoComplete="current-password" required />
            <button disabled={busy}>Send confirmation</button>
          </form>
          <p><Link href="/profile/change-password">Change password</Link></p>
        </>)}
    </section>
  </main>;
}
