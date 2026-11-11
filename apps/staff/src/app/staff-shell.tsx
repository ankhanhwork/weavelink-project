"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { AccountMenu } from "@weavelink/auth/account-menu";

import { linksFor, type StaffRole } from "../lib/staff-menu";

export function StaffShell({ children, consultant = false }: { children: ReactNode; consultant?: boolean }) {
  const pathname = usePathname();
  const [role, setRole] = useState<StaffRole | null>(null), [checked, setChecked] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(s => { if (active) { setRole(["Sales", "SalesAdmin", "SystemAdmin"].includes(s?.capability) ? s.capability : null); setChecked(true); } }).catch(() => { if (active) setChecked(true); });
    return () => { active = false; };
  }, []);
  const links = linksFor(role);
  return <div className="staff-app-shell">
    <aside className="staff-sidebar">
    <Link className="staff-sidebar-brand" href="/">DONY <small>STAFF PORTAL</small></Link>
      <p className="staff-sidebar-label">WORKSPACE</p>
      <nav aria-label="Staff navigation" aria-busy={!checked}>{links.map(({ href, label, icon }) => <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}><span aria-hidden="true">{icon}</span>{label}</Link>)}
        {checked && role === "SystemAdmin" && <p className="staff-sidebar-label">No commercial workspace for System Admin.</p>}</nav>
    </aside>
    <div className="staff-main-column"><header className="staff-toolbar"><span>{consultant || role === "Sales" ? "Sales workspace" : "Dony operations"}</span><AccountMenu portal="Staff" /></header>{children}</div>
  </div>;
}
