"use client";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { TableFooter } from "@weavelink/auth/table-footer";
import { DateRangeChip } from "../../table-kit";

type AuditEvent = { audit_event_id: string; occurred_at: string; severity: string; action: string; outcome: string; target_type: string; target_id: string; request_id: string;
  buyer_organization_context: string | null; actor_name: string | null; actor_email: string | null; details: Record<string, unknown> | null };
type Result = { events: AuditEvent[]; total: number; page: number; page_size: number; actions: string[]; from: string; to: string };
const when = (v: string) => new Date(v).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
// "Open target" only where a System Admin screen owns the target; other details stay redacted here.
const targetHref: Record<string, string> = { StaffAccount: "/system/staff", SystemConfig: "/system/configuration" };
const pageSize = 25;

export function SystemLogs() {
  const [filters, setFilters] = useState({ q: "", target_id:"", buyer_organization_id:"", severity: "", action: "", outcome: "", from: day(new Date(Date.now() - 30 * 86400000)), to: day(new Date()) });
  const [data, setData] = useState<Result | null>(null), [error, setError] = useState(""), [page, setPage] = useState(1), [open, setOpen] = useState<string | null>(null);
  const pending=useRef<AbortController|null>(null);
  const load = useCallback(async (next: number, f = filters) => {
    pending.current?.abort();
    const controller=new AbortController();pending.current=controller;
    setError("");
    const p = new URLSearchParams({ page: String(next), page_size: String(pageSize) });
    if (f.q.trim()) p.set("q", f.q.trim());
    for (const k of ["severity", "action", "outcome","target_id","buyer_organization_id"] as const) if (f[k]) p.set(k, f[k]);
    // Dates are Vietnam calendar days; the API receives the UTC instants of their start and end.
    if (f.from) p.set("from", new Date(`${f.from}T00:00:00+07:00`).toISOString());
    if (f.to) p.set("to", new Date(`${f.to}T23:59:59.999+07:00`).toISOString());
    try { const r = await fetch(`/api/system/logs?${p}`, { cache: "no-store",signal:controller.signal }), b = await r.json(); if(controller.signal.aborted)return; if (!r.ok) throw new Error(`${b.error?.message} (${b.error?.code})`); setData(b); setPage(next); }
    catch (e) { if(!controller.signal.aborted)setError(e instanceof Error ? e.message : "Logs are unavailable."); }
  }, [filters]);
  useEffect(() => { void load(1);return ()=>pending.current?.abort(); }, []);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } const t = setTimeout(() => void load(1, filters), 400); return () => clearTimeout(t); }, [filters]);
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); }
  const set = (k: keyof typeof filters) => (e: { target: { value: string } }) => setFilters({ ...filters, [k]: e.target.value });
  return <section aria-label="System logs" className="staff-accounts">
    <form className="admin-filters tb-toolbar" onSubmit={submit} aria-label="Filter logs">
      <label className="tb-search"><span className="tb-label">Search</span><input type="search" value={filters.q} onChange={set("q")} maxLength={100} placeholder="Actor, action, target or request ID" /></label>
      <label className="tb-chip tb-prefix tb-ico-tag"><span className="tb-label">Target ID</span><input className="tb-id" value={filters.target_id} onChange={set("target_id")} maxLength={36} placeholder="Any"/></label>
      <label className="tb-chip tb-prefix tb-ico-users"><span className="tb-label">Buyer org ID</span><input className="tb-id" value={filters.buyer_organization_id} onChange={set("buyer_organization_id")} maxLength={36} placeholder="Any"/></label>
      <label className="tb-chip tb-ico-flag"><span className="tb-label">Level</span><select value={filters.severity} onChange={set("severity")}><option value="">All levels</option><option>INFO</option><option>WARN</option><option>ERROR</option></select></label>
      <label className="tb-chip tb-ico-box"><span className="tb-label">Action</span><select value={filters.action} onChange={set("action")}><option value="">All actions</option>{(data?.actions ?? []).map(a => <option key={a} value={a}>{a}</option>)}</select></label>
      <label className="tb-chip tb-ico-sort"><span className="tb-label">Outcome</span><select value={filters.outcome} onChange={set("outcome")}><option value="">All outcomes</option><option>Succeeded</option><option>Rejected</option><option>Failed</option></select></label>
      <DateRangeChip label="Date range" from={filters.from} to={filters.to} onFrom={v => setFilters(f => ({ ...f, from: v }))} onTo={v => setFilters(f => ({ ...f, to: v }))} />
      <button type="button" className="filter-clear" onClick={() => setFilters({ q: "", target_id:"", buyer_organization_id:"", severity: "", action: "", outcome: "", from: day(new Date(Date.now() - 30 * 86400000)), to: day(new Date()) })}>Clear filters</button>
      
    </form>
    {error ? <p className="staff-accounts-error" role="alert">{error} <button type="button" onClick={()=>void load(page)}>Retry</button></p> : !data ? <p role="status">Loading logs…</p> : data.events.length === 0 ? <p className="admin-empty">No audit events match these filters.</p> :
      <div className="admin-table-wrap" role="region" aria-label="Audit events table" tabIndex={0}><table className="admin-table" data-cards>
        <thead><tr><th scope="col">Time</th><th scope="col">Level</th><th scope="col">Actor</th><th scope="col">Action</th><th scope="col">Target</th><th scope="col">Outcome</th><th scope="col">Details</th></tr></thead>
        <tbody>{data.events.map(e => <Fragment key={e.audit_event_id}><tr>
          <td>{when(e.occurred_at)}</td><td><span className={`staff-accounts-status is-${e.severity === "INFO" ? "active" : e.severity === "WARN" ? "invited" : "suspended"}`}>{e.severity}</span></td>
          <td>{e.actor_name ?? "System"}{e.actor_email && <><br /><small>{e.actor_email}</small></>}</td>
          <td>{e.action}</td>
          <td>{e.target_type}{e.buyer_organization_context && <><br /><small>{e.buyer_organization_context}</small></>}{targetHref[e.target_type] && <><br /><a href={targetHref[e.target_type]}>Open</a></>}</td>
          <td>{e.outcome}</td>
          <td><button type="button" aria-expanded={open === e.audit_event_id} aria-controls={`detail-${e.audit_event_id}`} onClick={() => setOpen(open === e.audit_event_id ? null : e.audit_event_id)}>{open === e.audit_event_id ? "Hide" : "Show"}</button></td>
        </tr>{open === e.audit_event_id && <tr id={`detail-${e.audit_event_id}`}><td colSpan={7}><dl className="system-facts"><dt>Request ID</dt><dd><code>{e.request_id}</code></dd><dt>Target ID</dt><dd><code>{e.target_id}</code></dd>
              {e.details && Object.entries(e.details).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{Array.isArray(v) ? v.join(", ") : String(v)}</dd></div>)}</dl></td></tr>}</Fragment>)}</tbody></table></div>}
    {!error && data && data.events.length > 0 && <TableFooter page={page} pageSize={pageSize} total={data.total} onPage={n => void load(n)} />}
  </section>;
}
