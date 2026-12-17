"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

import type { Lang } from "@weavelink/auth/language";

const links = { en: [["Home", "/"], ["Catalog", "/catalog"], ["My designs", "/designs"], ["My orders", "/orders"], ["About Dony", "/about"], ["Contact", "/contact"]], vi: [["Trang chủ", "/"], ["Sản phẩm", "/catalog"], ["Thiết kế của tôi", "/designs"], ["Đơn hàng của tôi", "/orders"], ["Về Dony", "/about"], ["Liên hệ", "/contact"]] } as const;

const customerOnly = ["/designs", "/orders"];

export function StoreNavigation({ lang, signedIn }: { lang: Lang; signedIn: boolean }) {
  const pathname = usePathname();
  return <nav className="store-nav" aria-label="Main navigation">{links[lang].filter(([, href]) => signedIn || !customerOnly.includes(href)).map(([label, href]) => {
    const active = href === "/" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`) || (href === "/catalog" && pathname.startsWith("/products/")) || (href === "/designs" && pathname.startsWith("/design-requests/"));
    return <Link key={href} href={href} aria-current={active ? "page" : undefined}>{label}</Link>;
  })}</nav>;
}
