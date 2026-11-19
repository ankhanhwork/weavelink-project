"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

import type { Lang } from "@weavelink/auth/language";

const links = { en: [["Home", "/"], ["Catalog", "/catalog"], ["About Dony", "/about"], ["Contact", "/contact"]], vi: [["Trang chủ", "/"], ["Sản phẩm", "/catalog"], ["Về Dony", "/about"], ["Liên hệ", "/contact"]] } as const;

export function StoreNavigation({ lang }: { lang: Lang }) {
  const pathname = usePathname();
  return <nav className="store-nav" aria-label="Main navigation">{links[lang].map(([label, href]) => {
    const active = href === "/" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`) || (href === "/catalog" && pathname.startsWith("/products/"));
    return <Link key={href} href={href} aria-current={active ? "page" : undefined}>{label}</Link>;
  })}</nav>;
}
