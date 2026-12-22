"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { AccountMenu } from "@weavelink/auth/account-menu";
import type { Lang } from "@weavelink/auth/language";
import { LanguageToggle } from "@weavelink/auth/language-toggle";

import { groupsFor, staffLinks, type NavIconName, type StaffRole } from "../lib/staff-menu";

const vi: Record<string, string> = {
  "Sales Pipeline": "Quy trình bán hàng", "My sales pipeline": "Khách hàng của tôi", "Design requests": "Yêu cầu thiết kế",
  "Design workspace": "Không gian thiết kế", Orders: "Đơn hàng", Contracts: "Hợp đồng", Payments: "Thanh toán",
  "Production Planning": "Kế hoạch sản xuất", Product: "Sản phẩm", Customer: "Khách hàng", Customers: "Khách hàng", Contract: "Hợp đồng", Analytics: "Phân tích", "Staff accounts": "Tài khoản nhân viên", "Customer accounts": "Tài khoản khách hàng",
  Configuration: "Cấu hình", "System logs": "Nhật ký hệ thống", "Collapse menu": "Thu gọn menu", "Expand menu": "Mở rộng menu", "Sales workspace": "Không gian Sales",
  "System administration": "Quản trị hệ thống", "Dony operations": "Vận hành Dony", Menu: "Menu", "Close menu": "Đóng menu",
};


// One stroke icon set for the sidebar (24px grid, 1.8 stroke) instead of mixed Unicode glyphs.
const navIconPaths: Record<NavIconName, string[]> = {
  pipeline: ["M3 4h18l-7 8.5V19l-4 2v-8.5z"],
  design: ["M12 19l7-7 3 3-7 7z", "M18 13l-1.5-7.5L2 2l3.5 14.5L13 18z", "M2 2l7.6 7.6", "M11 11.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"],
  orders: ["M21 8l-9-5-9 5 9 5z", "M3 8v8l9 5 9-5V8", "M12 13v8"],
  contracts: ["M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z", "M14 3v6h6", "M8 13h8", "M8 17h5"],
  payments: ["M3 6h18a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z", "M2 10h20", "M6 15h4"],
  planning: ["M8 2v4", "M16 2v4", "M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "M3 9h18", "M8 14h3", "M8 17h6"],
  products: ["M20.4 3.5L16 2a4 4 0 0 1-8 0L3.6 3.5a2 2 0 0 0-1.3 2.2l.6 3.5a1 1 0 0 0 1 .8H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.1a1 1 0 0 0 1-.8l.6-3.5a2 2 0 0 0-1.3-2.2z"],
  analytics: ["M3 3v18h18", "M8 17v-5", "M13 17V8", "M18 17V5"],
  staff: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z", "M22 21v-2a4 4 0 0 0-3-3.9", "M16 3.1a4 4 0 0 1 0 7.8"],
  settings: ["M4 21v-7", "M4 10V3", "M12 21v-9", "M12 8V3", "M20 21v-5", "M20 12V3", "M1 14h6", "M9 8h6", "M17 16h6"],
  logs: ["M8 6h13", "M8 12h13", "M8 18h13", "M3.5 6h.01", "M3.5 12h.01", "M3.5 18h.01"],
};
function NavIcon({ name }: { name: NavIconName }) {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{navIconPaths[name].map(d => <path key={d} d={d}/>)}</svg>;
}

export function StaffShell({ children, consultant = false, lang = "en" }: { children: ReactNode; consultant?: boolean; lang?: Lang }) {
  const pathname = usePathname();
  const t = (text: string) => (lang === "vi" ? vi[text] ?? text : text);
  const [role, setRole] = useState<StaffRole | null>(null), [checked, setChecked] = useState(false), [open, setOpen] = useState(false), [collapsed, setCollapsed] = useState(false);
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [groupOverrides, setGroupOverrides] = useState<{ path: string; open: Partial<Record<StaffRole, boolean>> } | null>(null);
  // Without a saved choice, tablets start with the icon rail so lists keep enough width.
  useEffect(() => { try { const saved = window.localStorage.getItem("staff-sidebar"); setCollapsed(window.innerWidth < 1200 || saved === "collapsed"); /* tablets and small laptops always start on the icon rail; the saved choice applies on wide screens */ } catch { /* storage blocked */ } }, []);
  const toggleCollapsed = () => setCollapsed(v => { try { window.localStorage.setItem("staff-sidebar", v ? "open" : "collapsed"); } catch { /* storage blocked */ } return !v; });
  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(s => { if (active) { setRole(s?.capability ?? null); setRoles(s?.roles ?? []); setChecked(true); } }).catch(() => { if (active) setChecked(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => { setOpen(false); }, [pathname]);
  // Phone card layout: copy each column header onto its cells so the CSS can print "Label  value" rows.
  useEffect(() => {
    let timer = 0;
    const label = () => document.querySelectorAll<HTMLTableElement>("table[data-cards]").forEach(t => {
      const heads = [...t.querySelectorAll("thead th")].map(h => (h.textContent ?? "").trim());
      t.querySelectorAll("tbody tr").forEach(r => [...r.children].forEach((c, i) => { const v = heads[i]; if (v && (c as HTMLElement).dataset.label !== v) (c as HTMLElement).dataset.label = v; }));
    });
    const observer = new MutationObserver(() => { window.clearTimeout(timer); timer = window.setTimeout(label, 60); });
    label();
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    return () => { observer.disconnect(); window.clearTimeout(timer); };
  }, []);
  // "/" jumps to the page's search box (Gmail/GitHub convention) unless the user is already typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
      const box = document.querySelector<HTMLInputElement>("main input[type=search], main .pl-search input, main input[name=q]");
      if (box) { e.preventDefault(); box.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const groups = groupsFor(roles);
  // A link also counts as current on pages it opens without a menu entry of their own (Sales Pipeline → payment transactions).
  const under = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  const isCurrent = (href: string) => under(href) || !!staffLinks.find(l => l.href === href)?.also?.some(under);
  const renderLink = ({ href, label, icon }: (typeof staffLinks)[number], group: string) =>
    <Link key={href} href={href} title={collapsed ? `${t(label)} · ${group}` : undefined} aria-current={isCurrent(href) ? "page" : undefined}>
      <span aria-hidden="true" className="staff-nav-icon"><NavIcon name={icon} /></span><span className="staff-nav-label">{t(label)}</span>
    </Link>;
  const currentGroup = groups.find(group => group.links.some(({ href }) => isCurrent(href)))?.role ?? role;
  const overrides = groupOverrides?.path === pathname ? groupOverrides.open : {};
  return <div className={`staff-app-shell${open ? " is-menu-open" : ""}${collapsed ? " is-collapsed" : ""}`}>
    <aside className="staff-sidebar" id="staff-sidebar">
    <Link className="staff-sidebar-brand" href="/">DONY <small>STAFF PORTAL</small></Link>
      <nav className="staff-nav-groups" aria-label="Staff navigation" aria-busy={!checked}>
        {groups.map(group => {
          const expanded = overrides[group.role] ?? group.role === currentGroup;
          const groupId = `staff-links-${group.role}`;
          return <div key={group.role} className="staff-nav-group">
            <button type="button" className="staff-nav-group-toggle" aria-expanded={expanded} aria-controls={groupId} aria-label={group.label} title={collapsed ? group.label : undefined}
              onClick={() => setGroupOverrides({ path: pathname, open: { ...overrides, [group.role]: !expanded } })}>
              <span>{collapsed ? <><span className="staff-nav-group-full">{group.label}</span><span className="staff-nav-group-short">{group.short}</span></> : group.label}</span>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m6 4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <div id={groupId} className="staff-nav-group-links" hidden={!expanded}>
              {group.links.map(link => renderLink(link, group.label))}
            </div>
          </div>;
        })}
      </nav>
    </aside>
    {open && <button type="button" className="staff-menu-backdrop" aria-label={t("Close menu")} onClick={() => setOpen(false)} />}
    <div className="staff-main-column"><header className="staff-toolbar"><button type="button" className="staff-collapse-toggle" aria-pressed={collapsed} aria-label={t(collapsed ? "Expand menu" : "Collapse menu")} title={t(collapsed ? "Expand menu" : "Collapse menu")} onClick={toggleCollapsed}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="M9 4.5v15" />{collapsed ? <path d="m13 10 2 2-2 2" /> : <path d="m15 10-2 2 2 2" />}</svg></button><button type="button" className="staff-menu-toggle" aria-controls="staff-sidebar" aria-expanded={open} onClick={() => setOpen(v => !v)}><span aria-hidden="true">☰</span><span className="visually-hidden">{t("Menu")}</span></button><span>{t(consultant || role === "Sales" ? "Sales workspace" : role === "SystemAdmin" ? "System administration" : "Dony operations")}</span><LanguageToggle lang={lang} /><AccountMenu portal="Staff" /></header>{children}</div>
  </div>;
}
