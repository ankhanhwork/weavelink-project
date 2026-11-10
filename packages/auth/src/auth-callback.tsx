"use client";

import { useEffect, useState } from "react";

export function AuthCallback() {
  const [message, setMessage] = useState("Checking your verification link…");
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = params.get("access_token");
    const type = params.get("type");
    window.history.replaceState(null, "", window.location.pathname);
    if (!accessToken || type !== "signup") {
      setMessage("This verification link is invalid or expired. Request another email.");
      return;
    }
    void fetch("/api/auth/verify-email", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ access_token: accessToken }),
    }).then(async response => {
      const body = await response.json();
      setMessage(response.ok ? body.message : body.error?.message ?? "Unable to verify this email.");
      setVerified(response.ok);
    }).catch(() => setMessage("Email verification is temporarily unavailable. Try again later."));
  }, []);

  return <main><p className="eyebrow">WEAVELINK · STOREFRONT</p><h1>Verify your email</h1>
    <p aria-live="polite">{message}</p>{verified && <p><a href="/login">Continue to sign in</a></p>}
  </main>;
}
