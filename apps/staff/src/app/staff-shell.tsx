"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { AccountMenu } from "@weavelink/auth/account-menu";
import type { Lang } from "@weavelink/auth/language";
import { LanguageToggle } from "@weavelink/auth/language-toggle";

import { linksFor, type StaffRole } from "../lib/staff-menu";

const vi: Record<string, string> = {
  "Sales pipeline": "Quy trình bán hàng", "My sales pipeline": "Khách hàng của tôi", "Design requests": "Yêu cầu thiết kế",
  "Design workspace": "Không gian thiết kế", Orders: "Đơn hàng", Contracts: "Hợp đồng", Payments: "Thanh toán",
  "Production planning": "Kế hoạch sản xuất", Products: "Sản phẩm", Analytics: "Phân tích", "Staff accounts": "Tài khoản nhân viên",
  Configuration: "Cấu hình", "System logs": "Nhật ký hệ thống", "Collapse menu": "Thu gọn menu", "Expand menu": "Mở rộng menu", WORKSPACE: "KHÔNG GIAN LÀM VIỆC", "Sales workspace": "Không gian Sales",
  "System administration": "Quản trị hệ thống", "Dony operations": "Vận hành Dony", Menu: "Menu", "Close menu": "Đóng menu",
};

export function StaffShell({ children, consultant = false, lang = "en" }: { children: ReactNode; consultant?: boolean; lang?: Lang }) {
  const pathname = usePathname();
  const t = (text: string) => (lang === "vi" ? vi[text] ?? text : text);
  const [role, setRole] = useState<StaffRole | null>(null), [checked, setChecked] = useState(false), [open, setOpen] = useState(false), [collapsed, setCollapsed] = useState(false);
  // Without a saved choice, tablets start with the icon rail so lists keep enough width.
  useEffect(() => { try { const saved = window.localStorage.getItem("staff-sidebar"); setCollapsed(saved ? saved === "collapsed" : window.innerWidth < 1200); } catch { /* storage blocked */ } }, []);
  const toggleCollapsed = () => setCollapsed(v => { try { window.localStorage.setItem("staff-sidebar", v ? "open" : "collapsed"); } catch { /* storage blocked */ } return !v; });
  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(s => { if (active) { setRole(["Sales", "SalesAdmin", "SystemAdmin"].includes(s?.capability) ? s.capability : null); setChecked(true); } }).catch(() => { if (active) setChecked(true); });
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
  const links = linksFor(role);
  return <div className={`staff-app-shell${open ? " is-menu-open" : ""}${collapsed ? " is-collapsed" : ""}`}>
    <aside className="staff-sidebar" id="staff-sidebar">
    <Link className="staff-sidebar-brand" href="/">DONY <small>STAFF PORTAL</small></Link>
      <p className="staff-sidebar-label">{t("WORKSPACE")}</p>
      <nav aria-label="Staff navigation" aria-busy={!checked}>{links.map(({ href, label, icon }) => <Link key={href} href={href} title={collapsed ? t(label) : undefined} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}><span aria-hidden="true">{icon}</span><span className="staff-nav-label">{t(label)}</span></Link>)}</nav>
    </aside>
    {open && <button type="button" className="staff-menu-backdrop" aria-label={t("Close menu")} onClick={() => setOpen(false)} />}
    <div className="staff-main-column"><header className="staff-toolbar"><button type="button" className="staff-collapse-toggle" aria-pressed={collapsed} aria-label={t(collapsed ? "Expand menu" : "Collapse menu")} title={t(collapsed ? "Expand menu" : "Collapse menu")} onClick={toggleCollapsed}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="M9 4.5v15" />{collapsed ? <path d="m13 10 2 2-2 2" /> : <path d="m15 10-2 2 2 2" />}</svg></button><button type="button" className="staff-menu-toggle" aria-controls="staff-sidebar" aria-expanded={open} onClick={() => setOpen(v => !v)}><span aria-hidden="true">☰</span><span className="visually-hidden">{t("Menu")}</span></button><span>{t(consultant || role === "Sales" ? "Sales workspace" : role === "SystemAdmin" ? "System administration" : "Dony operations")}</span><LanguageToggle lang={lang} /><AccountMenu portal="Staff" /></header>{children}</div>
  </div>;
}
