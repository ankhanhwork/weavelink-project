"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

const links = [["Home", "/"], ["Catalog", "/catalog"], ["About Dony", "/about"], ["Contact", "/contact"]] as const;

export function StoreNavigation() {
  const pathname = usePathname();
  return <nav className="store-nav" aria-label="Main navigation">{links.map(([label, href]) => {
    const active = href === "/" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`) || (href === "/catalog" && pathname.startsWith("/products/"));
    return <Link key={href} href={href} aria-current={active ? "page" : undefined}>{label}</Link>;
  })}</nav>;
}
