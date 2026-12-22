"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { AccountMenu } from "@weavelink/auth/account-menu";
import type { Lang } from "@weavelink/auth/language";
import { LanguageToggle } from "@weavelink/auth/language-toggle";

const links = { en: [["Home", "/"], ["Catalog", "/catalog"], ["My designs", "/designs"], ["My orders", "/orders"], ["Contact", "/contact"]], vi: [["Trang chủ", "/"], ["Sản phẩm", "/catalog"], ["Thiết kế của tôi", "/designs"], ["Đơn hàng của tôi", "/orders"], ["Liên hệ", "/contact"]] } as const;

const customerOnly = ["/designs", "/orders"];

export function StoreHeaderControls({ lang }: { lang: Lang }) {
  return <AccountMenu portal="Customer" renderNavigation={signedIn => <>
    <StoreNavigation lang={lang} signedIn={signedIn} />
    <LanguageToggle lang={lang} />
  </>} />;
}

function StoreNavigation({ lang, signedIn }: { lang: Lang; signedIn: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: Event) => {
      if (!nav.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open]);

  return <nav ref={nav} className="store-nav" aria-label="Main navigation" onKeyDown={event => {
    if (open && event.key === "Escape") {
      setOpen(false);
      toggle.current?.focus();
    }
  }}>
    {signedIn && <button ref={toggle} type="button" className="store-nav-toggle" aria-label={lang === "vi" ? "Menu chính" : "Main menu"}
      aria-expanded={open} aria-controls="store-links" onClick={() => setOpen(!open)}>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d={open ? "M5 5l14 14M19 5L5 19" : "M3 5h18M3 12h18M3 19h18"} />
      </svg>
    </button>}
    <div id="store-links" className="store-links">{links[lang].filter(([, href]) => signedIn || !customerOnly.includes(href)).map(([label, href]) => {
      const active = href === "/" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`) || (href === "/catalog" && pathname.startsWith("/products/")) || (href === "/designs" && pathname.startsWith("/design-requests/"));
      return <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>{label}</Link>;
    })}</div>
  </nav>;
}
