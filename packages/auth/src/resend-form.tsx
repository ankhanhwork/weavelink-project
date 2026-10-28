"use client";
import { useState } from "react";
import type { FormEvent } from "react";

export function ResendForm({initialEmail=""}:{initialEmail?:string}) {
  const [email,setEmail]=useState(initialEmail),[pending,setPending]=useState(false),[message,setMessage]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setPending(true);setMessage("");
    try {
      const response=await fetch("/api/auth/resend-verification",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});
      const body=await response.json();setMessage(response.ok?body.message:body.error?.message??"Unable to request verification.");
    } catch {setMessage("Verification is temporarily unavailable.");}
    finally {setPending(false);}
  }
  return <form className="auth-form resend-form" onSubmit={submit}>
    <label htmlFor="resend-email">Email for verification</label>
    <input id="resend-email" type="email" value={email} onChange={event=>setEmail(event.target.value)} required maxLength={254}/>
    <button disabled={pending}>{pending?"Sending…":"Resend verification"}</button>
    <p aria-live="polite">{message}</p>
  </form>;
}
