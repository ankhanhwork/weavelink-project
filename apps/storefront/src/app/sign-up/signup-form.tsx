"use client";
import { useState } from "react";
import type { FormEvent } from "react";
import { ResendForm } from "@weavelink/auth/resend-form";
import { VerifyCodeForm } from "@weavelink/auth/auth-callback";
import { PasswordInput } from "@weavelink/auth/password-input";

export function SignupForm() {
  const [pending,setPending]=useState(false),[message,setMessage]=useState(""),[failed,setFailed]=useState(false),[accepted,setAccepted]=useState(false),[email,setEmail]=useState(""),[emailInUse,setEmailInUse]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();const form=event.currentTarget,data=new FormData(form);
    // S04 #6: the confirmation must match exactly; checked here so the customer sees why, the server checks again.
    if(data.get("password")!==data.get("confirmation")){setFailed(true);setMessage("The two passwords do not match.");return;}
    if([...String(data.get("password"))].length>128){setFailed(true);setMessage("Use at most 128 characters for the password.");return;}
    setPending(true);setMessage("");setFailed(false);setEmailInUse(false);
    let keepSecrets=false;
    try {
      const response=await fetch("/api/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        full_name:data.get("full_name"),email:data.get("email"),password:data.get("password"),confirmation:data.get("confirmation"),
      })});
      const body=await response.json();
      // Owner decision 2026-11-29: a taken email is flagged on the Email field and every entered value is kept.
      if(body.error?.code==="EMAIL_IN_USE"){
        keepSecrets=true;setEmailInUse(true);
        const input=document.getElementById("signup-email");
        input?.scrollIntoView({behavior:"smooth",block:"center"});input?.focus({preventScroll:true});
        return;
      }
      setMessage(response.ok?body.message:body.error?.message??"Unable to create account.");setAccepted(response.ok);setFailed(!response.ok);
    } catch {setMessage("Registration is temporarily unavailable.");setFailed(true);}
    finally {
      if(!keepSecrets)for(const key of ["password","confirmation"]) {const input=form.elements.namedItem(key);if(input instanceof HTMLInputElement)input.value="";}
      setPending(false);
    }
  }
  // QA #5: after a successful sign-up the form gives way to one verification step (email shown once, code, Verify, Resend).
  if(accepted)return <div className="signup-verify"><p aria-live="polite">{message}</p>
    <p>We sent a verification email to <strong>{email}</strong>. Open its link, or enter its 6-digit code here.</p>
    <VerifyCodeForm initialEmail={email} lockedEmail /><ResendForm initialEmail={email} lockedEmail label="Resend verification code" /></div>;
  return <><form className="auth-form" onSubmit={submit}><fieldset disabled={pending}>
    <label htmlFor="signup-name">Full name</label><input id="signup-name" name="full_name" autoComplete="name" maxLength={100} required />
    <label htmlFor="signup-email">Email</label><input id="signup-email" name="email" type="email" autoComplete="email" maxLength={254} value={email} onChange={event=>{setEmail(event.target.value);setEmailInUse(false);}}
      aria-invalid={emailInUse||undefined} aria-describedby={emailInUse?"signup-email-error":undefined} required />
    {emailInUse&&<p id="signup-email-error" className="auth-field-error" role="alert">This email is already in use. Enter a different email or <a href="/login">Sign in</a>.</p>}
    <label htmlFor="signup-password">Password</label><PasswordInput id="signup-password" name="password" autoComplete="new-password" minLength={12} maxLength={128} aria-describedby="signup-password-hint" required />
    <p id="signup-password-hint" className="auth-password-hint">12–128 characters. Spaces allowed.</p>
    <label htmlFor="signup-confirmation">Confirm password</label><PasswordInput id="signup-confirmation" name="confirmation" autoComplete="new-password" minLength={12} maxLength={128} required />
    <button>{pending?"Creating account…":"Create account"}</button></fieldset>
    {failed?<p className="auth-error" role="alert">{message}</p>:<p aria-live="polite">{message}</p>}</form></>;
}
