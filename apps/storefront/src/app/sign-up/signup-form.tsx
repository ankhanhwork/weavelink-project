"use client";
import { useState } from "react";
import type { FormEvent } from "react";
import { ResendForm } from "@weavelink/auth/resend-form";
import { VerifyCodeForm } from "@weavelink/auth/auth-callback";

export function SignupForm() {
  const [pending,setPending]=useState(false),[message,setMessage]=useState(""),[accepted,setAccepted]=useState(false),[email,setEmail]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();const form=event.currentTarget,data=new FormData(form);setPending(true);setMessage("");
    try {
      const response=await fetch("/api/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        full_name:data.get("full_name"),email:data.get("email"),password:data.get("password"),confirmation:data.get("confirmation"),
      })});
      const body=await response.json();setMessage(response.ok?body.message:body.error?.message??"Unable to create account.");setAccepted(response.ok);
    } catch {setMessage("Registration is temporarily unavailable.");}
    finally {
      for(const key of ["password","confirmation"]) {const input=form.elements.namedItem(key);if(input instanceof HTMLInputElement)input.value="";}
      setPending(false);
    }
  }
  return <><form className="auth-form" onSubmit={submit}><fieldset disabled={pending}>
    <label htmlFor="signup-name">Full name</label><input id="signup-name" name="full_name" autoComplete="name" maxLength={100} required />
    <label htmlFor="signup-email">Email</label><input id="signup-email" name="email" type="email" autoComplete="email" maxLength={254} value={email} onChange={event=>setEmail(event.target.value)} required />
    <label htmlFor="signup-password">Password</label><input id="signup-password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={256} required />
    <label htmlFor="signup-confirmation">Confirm password</label><input id="signup-confirmation" name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={256} required />
    <button>{pending?"Creating account…":"Create account"}</button></fieldset><p aria-live="polite">{message}</p></form>
    {accepted&&<><p>Open the link in the email, or enter its 6-digit code here.</p><VerifyCodeForm initialEmail={email} /><ResendForm initialEmail={email} /></>}</>;
}
