"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { NotificationPanel } from "./notification-panel.tsx";
import {notifySessionChange} from './session-change.ts';

export function AccountMenu({ portal, renderNavigation }: {
  portal: "Customer" | "Staff";
  renderNavigation?: (signedIn: boolean) => ReactNode;
}) {
  const [signedIn, setSignedIn] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const menuRef = useRef<HTMLElement>(null);
  const unreadLabel = unread > 99 ? "99+" : unread;
  const avatarRef = useRef<HTMLButtonElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const customer = portal === "Customer";
  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/session?optional=1", { cache: "no-store" }).then(response => {
      if (mounted) { setSignedIn(response.status === 200); setSessionChecked(true); }
    }).catch(() => { if (mounted) setSessionChecked(true); });
    return () => { mounted = false; };
  }, []);
  // Unread badge on the bell: read on sign-in and again whenever the panel closes (reads may have changed).
  useEffect(() => {
    if (!signedIn || notificationsOpen) return;
    const controller = new AbortController();
    fetch("/api/notifications?page=1", { cache: "no-store", signal: controller.signal })
      .then(r => r.ok ? r.json() : null).then(b => { if (b && Number.isInteger(b.unread)) setUnread(b.unread); }).catch(() => {});
    return () => controller.abort();
  }, [signedIn, notificationsOpen]);
  useEffect(() => {
    if (!accountOpen && !notificationsOpen) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setAccountOpen(false);
        setNotificationsOpen(false);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (accountOpen) {
        setAccountOpen(false);
        avatarRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountOpen, notificationsOpen]);

  async function signOut() {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      const result = await response.json();
      if (response.ok) {setSignedIn(false);notifySessionChange();window.location.assign(result.return_to);}
      else setMessage("Sign-out did not complete. Please try again.");
    } catch { setMessage("Sign-out did not complete. Please try again."); }
    finally { setPending(false); }
  }

  return <>
    {renderNavigation?.(signedIn)}
    <nav ref={menuRef} aria-label="Account" aria-busy={!sessionChecked} className={customer ? "store-account-menu" : "staff-account-menu"}>
      {!sessionChecked?<span className={`account-menu-placeholder ${portal==="Customer"?"account-menu-placeholder-customer":"account-menu-placeholder-staff"}`} aria-hidden="true"><i/><i/></span>:<span key={signedIn?"signed-in":"signed-out"} className="account-menu-content">
      {signedIn ? <>
        <span className="account-notification-wrap">
          <button ref={bellRef} type="button" aria-label={unread ? `Notifications, ${unreadLabel} unread` : "Notifications"} aria-description={unread > 99 ? `${unread} unread notifications` : undefined} aria-expanded={notificationsOpen} aria-controls={notificationsOpen ? "account-notifications-panel" : undefined} className="account-notifications" onClick={() => { setAccountOpen(false); setNotificationsOpen(open => !open); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
            {unread > 0 && <span className="account-unread-badge" aria-hidden="true">{unreadLabel}</span>}
          </button>
          {notificationsOpen && <NotificationPanel id="account-notifications-panel" inline onClose={() => { setNotificationsOpen(false); bellRef.current?.focus(); }} portal={portal} />}
        </span>
        <span className="account-avatar-wrap">
          <button ref={avatarRef} type="button" aria-label="My account" aria-expanded={accountOpen} aria-controls={accountOpen ? "store-account-dropdown" : undefined} className="account-avatar" onClick={() => { setNotificationsOpen(false); setAccountOpen(open => !open); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>
          </button>
          {accountOpen && <div id="store-account-dropdown" className="store-account-dropdown">
            {customer && <span className="account-dropdown-label">My account</span>}
            <Link href="/profile" onClick={() => setAccountOpen(false)}>{customer ? "My info" : "My Profile"}</Link>
            <button type="button" onClick={signOut} disabled={pending}>{pending ? "Signing out…" : "Sign out"}</button>
          </div>}
        </span>
      </>
        : portal==="Customer"?<><a href="/login" className="store-sign-in">Sign in</a><a href="/sign-up" className="store-sign-up">Sign up</a></>:<a href="/staff/login">Sign in</a>}
      </span>}
      {message && <span role="alert">{message}</span>}
    </nav>
  </>;
}
