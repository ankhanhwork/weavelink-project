"use client";
import "./notification-panel.css";

import { useEffect, useState } from "react";

export function AccountMenu({ portal }: { portal: "Customer" | "Staff" }) {
  const [signedIn, setSignedIn] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/session", { cache: "no-store" }).then(response => {
      if (mounted) setSignedIn(response.ok);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  async function signOut() {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      const result = await response.json();
      if (response.ok) window.location.assign(result.return_to);
      else setMessage("Sign-out did not complete. Please try again.");
    } catch { setMessage("Sign-out did not complete. Please try again."); }
    finally { setPending(false); }
  }

  return (
    <nav aria-label="Account">
      {signedIn ? <><a href={window.location.pathname==="/notifications"?window.location.pathname+window.location.search:`/notifications?return_to=${encodeURIComponent(window.location.pathname+window.location.search)}`} className="account-notifications">Notifications</a><button onClick={signOut} disabled={pending}>{pending ? "Signing out…" : "Sign out"}</button></>
        : <a href={portal === "Customer" ? "/login" : "/staff/login"}>Sign in</a>}
      {message && <span role="alert">{message}</span>}
    </nav>
  );
}
