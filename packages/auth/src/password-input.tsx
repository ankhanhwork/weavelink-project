"use client";
import { useState } from "react";
import type { InputHTMLAttributes } from "react";

// Password field with a show/hide eye button (Storefront /login and /sign-up). Styles: .password-field / .password-toggle.
export function PasswordInput({ id, ...input }: InputHTMLAttributes<HTMLInputElement> & { id: string }) {
  const [shown, setShown] = useState(false);
  return <div className="password-field">
    <input id={id} {...input} type={shown ? "text" : "password"} />
    <button type="button" className="password-toggle" aria-controls={id} aria-pressed={shown} aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(v => !v)}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>{shown && <path d="M3 3l18 18"/>}</svg>
    </button>
  </div>;
}
