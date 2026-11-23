"use client";
import { useState } from "react";
import type { FormEvent } from "react";

// QA #5/#7: `lockedEmail` reuses an email already shown on the page instead of a third email box.
export function ResendForm({initialEmail="",lockedEmail=false,label="Resend verification"}:{initialEmail?:string;lockedEmail?:boolean;label?:string}) {
  const [email,setEmail]=useState(initialEmail),[pending,setPending]=useState(false),[message,setMessage]=useState(""),[failed,setFailed]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setPending(true);setMessage("");setFailed(false);
    try {
      const response=await fetch("/api/auth/resend-verification",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:lockedEmail?initialEmail:email})});
      const body=await response.json();
      // The acknowledgement stays generic (no account probing); the time shows a repeated click did something.
      if(response.ok)setMessage(`${body.message} (${new Date().toLocaleTimeString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit",second:"2-digit"})})`);
      else {setMessage(body.error?.message??"Unable to request verification.");setFailed(true);}
    } catch {setMessage("Verification is temporarily unavailable.");setFailed(true);}
    finally {setPending(false);}
  }
  return <form className="auth-form resend-form" onSubmit={submit}>
    {!lockedEmail&&<><label htmlFor="resend-email">Email for verification</label>
    <input id="resend-email" type="email" value={email} onChange={event=>setEmail(event.target.value)} required maxLength={254}/></>}
    <button className="auth-secondary" disabled={pending}>{pending?"Sending…":label}</button>
    {failed?<p className="auth-error" role="alert">{message}</p>:<p aria-live="polite">{message}</p>}
  </form>;
}
