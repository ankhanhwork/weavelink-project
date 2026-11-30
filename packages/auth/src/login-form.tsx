"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { VERIFIED_EMAIL_KEY } from "./auth-callback.tsx";
import { ResendForm } from "./resend-form.tsx";
import { PasswordInput } from "./password-input.tsx";
import {notifySessionChange} from './session-change.ts';

export function LoginForm({ returnTo, allowRegistration=false }: { returnTo?: string; allowRegistration?: boolean }) {
  // Only the Storefront login shows registration and verification actions.
  const storefront = allowRegistration;
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [unverifiedEmail,setUnverifiedEmail]=useState<string|null>(null);
  const [verifiedNotice,setVerifiedNotice]=useState(false);
  const emailInput=useRef<HTMLInputElement>(null);

  // Arrival from email verification: fill the address, focus the password and show a notice for about 4.5 seconds.
  useEffect(()=>{
    if(!storefront||new URLSearchParams(window.location.search).get("verified")!=="1")return;
    window.history.replaceState(null,"",window.location.pathname);
    let email="";
    try{email=sessionStorage.getItem(VERIFIED_EMAIL_KEY)??"";sessionStorage.removeItem(VERIFIED_EMAIL_KEY);}catch{/* storage blocked */}
    if(email&&emailInput.current){emailInput.current.value=email;document.getElementById("password")?.focus();}
    setVerifiedNotice(true);
    const timer=window.setTimeout(()=>setVerifiedNotice(false),4500);
    return ()=>window.clearTimeout(timer);
  },[storefront]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.get("email"), password: data.get("password"), return_to: returnTo }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error?.message ?? "Sign-in failed. Please try again.");
        // QA #2: offer a new verification email only when the server says the account is unverified.
        setUnverifiedEmail(result.error?.code === "EMAIL_NOT_VERIFIED" ? String(data.get("email") ?? "") : null);
        return;
      }
      notifySessionChange();window.location.assign(result.return_to);
    } catch { setMessage("Sign-in is temporarily unavailable. Please try again."); }
    finally {
      const password = form.elements.namedItem("password");
      if (password instanceof HTMLInputElement) password.value = "";
      setPending(false);
    }
  }

  return (
    <><form className="auth-form" onSubmit={submit}>
      <fieldset disabled={pending}>
        <legend className="visually-hidden">Sign-in details</legend>
        <label htmlFor="email">Email address</label>
        <input ref={emailInput} id="email" name="email" type="email" autoComplete="username" maxLength={254} required />
        <label htmlFor="password">Password</label>
        {storefront ? <PasswordInput id="password" name="password" autoComplete="current-password" maxLength={256} required />
          : <input id="password" name="password" type="password" autoComplete="current-password" maxLength={256} required />}
        {storefront && <p className="auth-forgot"><a href="/forgot-password">Forgot password?</a></p>}
        <button type="submit">{pending ? "Signing in…" : "Sign in"}</button>
      </fieldset>
      <p aria-live="polite">{pending ? "Checking your details…" : ""}</p>
      {message && <p className="auth-error" role="alert">{message}</p>}
    </form>{allowRegistration&&<p><a href="/sign-up">Create account</a></p>}
    {allowRegistration&&unverifiedEmail!==null&&<ResendForm initialEmail={unverifiedEmail} />}
    {verifiedNotice&&<div className="auth-toast" role="status"><span className="auth-toast-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      <span><strong>Email verified successfully</strong><span>Your account is ready!</span></span></div>}</>
  );
}
