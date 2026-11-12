"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { AccountMenu } from "@weavelink/auth/account-menu";

const adminLinks = [
  ["/admin/pipeline", "Sales pipeline", "↗"],
  ["/admin/design-requests", "Design requests", "◇"],
  ["/admin/orders", "Orders", "▤"],
  ["/admin/contracts", "Contracts", "▧"],
  ["/admin/payments", "Payments", "▭"],
  ["/admin/production-planning", "Production planning", "↳"],
  ["/admin/products", "Products", "◈"],
];
const consultantLinks = [
  ["/consultant/pipeline", "My sales pipeline", "↗"],
  ["/consultant/design-workspace", "Design workspace", "◇"],
];

export function StaffShell({ children, consultant = false }: { children: ReactNode; consultant?: boolean }) {
  const pathname = usePathname();
  const links = consultant ? consultantLinks : adminLinks;
  return <div className="staff-app-shell">
    <aside className="staff-sidebar">
    <Link className="staff-sidebar-brand" href="/">DONY <small>STAFF PORTAL</small></Link>
      <p className="staff-sidebar-label">WORKSPACE</p>
      <nav aria-label="Staff navigation">{links.map(([href, label, icon]) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}><span aria-hidden="true">{icon}</span>{label}</Link>)}</nav>
    </aside>
    <div className="staff-main-column"><header className="staff-toolbar"><span>{consultant ? "Sales workspace" : "Dony operations"}</span><AccountMenu portal="Staff" /></header>{children}</div>
  </div>;
}
