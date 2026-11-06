"use client";
import { useEffect,useRef,useState } from "react";

export function VerifyEmail() {
  const started=useRef(false),[message,setMessage]=useState("Checking your verification link…");
  useEffect(()=>{
    if(started.current)return;started.current=true;
    const token=new URLSearchParams(window.location.hash.slice(1)).get("token");
    window.history.replaceState(null,"",window.location.pathname);
    if(!token){setMessage("This link is invalid or expired. Request a new verification email.");return;}
    fetch("/api/auth/verify-email",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token})})
      .then(async response=>{const body=await response.json();setMessage(response.ok?body.message:body.error?.message??"Verification failed.");})
      .catch(()=>setMessage("Verification is temporarily unavailable. Request a new verification email."));
  },[]);
  return <p aria-live="polite">{message}</p>;
}
