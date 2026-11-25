"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { NotificationPanel } from "./notification-panel.tsx";
import {notifySessionChange} from './session-change.ts';

export function AccountMenu({ portal }: { portal: "Customer" | "Staff" }) {
  const [signedIn, setSignedIn] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/session", { cache: "no-store" }).then(response => {
      if (mounted) { setSignedIn(response.ok); setSessionChecked(true); }
    }).catch(() => { if (mounted) setSessionChecked(true); });
    return () => { mounted = false; };
  }, []);
  useEffect(()=>{if(!accountOpen)return;const close=(event:KeyboardEvent)=>{if(event.key==="Escape")setAccountOpen(false);};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close);},[accountOpen]);

  async function signOut() {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      const result = await response.json();
      if (response.ok) {notifySessionChange();window.location.assign(result.return_to);}
      else setMessage("Sign-out did not complete. Please try again.");
    } catch { setMessage("Sign-out did not complete. Please try again."); }
    finally { setPending(false); }
  }

  return (
    <nav aria-label="Account" aria-busy={!sessionChecked} className={portal==="Customer"?"store-account-menu":""}>
      {!sessionChecked?<span className={`account-menu-placeholder ${portal==="Customer"?"account-menu-placeholder-customer":"account-menu-placeholder-staff"}`} aria-hidden="true"><i/><i/></span>:<span key={signedIn?"signed-in":"signed-out"} className="account-menu-content">
      {signedIn&&portal==="Customer"?<>
        <span className="account-notification-wrap"><button type="button" aria-label="Notifications" aria-expanded={notificationsOpen} aria-controls="account-notifications-panel" onClick={() => setNotificationsOpen(open => !open)} className="account-notifications"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></button>{notificationsOpen&&<NotificationPanel id="account-notifications-panel" inline onClose={()=>setNotificationsOpen(false)} portal={portal}/>}</span>
        <span className="account-avatar-wrap"><button type="button" aria-label="My account" aria-expanded={accountOpen} aria-controls="store-account-dropdown" className="account-avatar" onClick={()=>setAccountOpen(open=>!open)}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg></button>{accountOpen&&<div id="store-account-dropdown" className="store-account-dropdown"><span className="account-dropdown-label">My account</span><Link href="/designs">My designs</Link><Link href="/orders">My orders</Link><Link href="/profile">My info</Link><button type="button" onClick={signOut} disabled={pending}>{pending?"Signing out…":"Sign out"}</button></div>}</span>
      </>:signedIn?<><span className="account-notification-wrap"><button type="button" aria-expanded={notificationsOpen} aria-controls="account-notifications-panel" onClick={() => setNotificationsOpen(open => !open)} className="account-notifications">Notifications</button>{notificationsOpen&&<NotificationPanel id="account-notifications-panel" inline onClose={()=>setNotificationsOpen(false)} portal={portal}/>}</span><Link href="/profile">My profile</Link><button onClick={signOut} disabled={pending}>{pending ? "Signing out…" : "Sign out"}</button></>
        : portal==="Customer"?<><a href="/login" className="store-sign-in">Sign in</a><a href="/sign-up" className="store-sign-up">Sign up</a></>:<a href="/staff/login">Sign in</a>}
      </span>}
      {message && <span role="alert">{message}</span>}
    </nav>
  );
}
