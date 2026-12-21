"use client";
import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { UnsavedGuard } from "@weavelink/auth/unsaved-guard";
import { TableFooter } from "@weavelink/auth/table-footer";
import { call, delivery, roleLabel, type ApiError } from "./staff-actions";
import { StaffRoleFields } from "./role-fields";

type Work = Record<string, number>;
type Staff = { staff_account_id: string; full_name: string; work_email: string; role: string; roles: string[]; status: string; version: number; activated_at: string | null; deleted_at: string | null;
  invitation: { expires_at: string; accepted_at: string | null; delivery_status: string; expired: boolean } | null; open_work_counts: Work; last_active_system_admin: boolean };
const workLabel: Record<string, string> = { active_customer_assignments: "assigned customers", active_design_requests: "design requests", active_orders: "open orders", payment_exceptions: "refund exceptions", production_exceptions: "open production runs" };
const when = (value: string) => new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const total = (work: Work) => Object.values(work).reduce((n, v) => n + Number(v), 0);
const rolesOf = (staff: Staff) => staff.roles ?? [staff.role];
const roleNames = (staff: Staff) => rolesOf(staff).map(role => roleLabel[role] ?? role).join(", ");

export function StaffAccounts({ initialSearch = "" }: { initialSearch?: string }) {
  const [rows, setRows] = useState<Staff[] | null>(null), [count, setCount] = useState(0), [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ role: "", status: "", q: initialSearch }), [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState(""), [error, setError] = useState<ApiError | null>(null), [busy, setBusy] = useState(false);
  // The edit dialog has unsaved changes once a field is typed in; leaving the page then asks first.
  const [editDirty, setEditDirty] = useState(false);
  const [editing, setEditing] = useState<Staff | null>(null), [removing, setRemoving] = useState<Staff | null>(null), [confirmation, setConfirmation] = useState("");
  const deleteKeys = useRef<Record<string, string>>({});

  const load = useCallback(async (next = page, f = filters) => {
    setLoadError("");
    const params = new URLSearchParams({ page: String(next), page_size: "20" });
    for (const [k, v] of Object.entries(f)) if (v.trim()) params.set(k, v.trim());
    try {
      const response = await fetch(`/api/system/staff?${params}`, { cache: "no-store" }), body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Staff accounts are unavailable.");
      setRows(body.staff_accounts); setCount(body.total); setPage(next);
    } catch (e) { setRows([]); setLoadError(e instanceof Error ? e.message : "Staff accounts are unavailable."); }
  }, [page, filters]);
  useEffect(() => { void load(1); }, []);
  // Escape closes an open dialog (S48 §8 keyboard operation).
  useEffect(() => { const close = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) { setEditing(null); setRemoving(null); } }; window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close); }, [busy]);

  async function run(action: () => Promise<string>) {
    if (busy) return;
    setBusy(true); setError(null); setNotice("");
    try { setNotice(await action()); await load(); } catch (e) { setError(e as ApiError); if ((e as ApiError).code === "VERSION_CONFLICT") await load(); } finally { setBusy(false); }
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const fields = new FormData(event.currentTarget);
    const data = Object.fromEntries(fields) as Record<string, string>, changes: Record<string, unknown> = { expected_version: editing.version };
    if (data.full_name.trim() !== editing.full_name) changes.full_name = data.full_name;
    if (data.work_email.trim().toLowerCase() !== editing.work_email) changes.work_email = data.work_email;
    const roles = fields.getAll("roles").map(String).sort();
    if (roles.join() !== [...rolesOf(editing)].sort().join()) changes.roles = roles;
    if (Object.keys(changes).length === 1) { setEditing(null); return; }
    void run(async () => { await call(`/api/system/staff/${editing.staff_account_id}`, "PATCH", changes); setEditing(null); return `Saved ${data.full_name}. Their open Staff sessions were signed out if their role or email changed.`; });
  }
  const setStatus = async (s: Staff, status: "Active" | "Suspended") => {
    if (status === "Suspended" && !await confirmDialog(`Suspend ${s.full_name}? They are signed out and cannot use the Staff Portal until reactivated.`)) return;
    void run(async () => { await call(`/api/system/staff/${s.staff_account_id}`, "PATCH", { expected_version: s.version, status }); return `${s.full_name} is now ${status}.`; });
  };
  const resend = (s: Staff) => void run(async () => { const r = await call(`/api/system/staff/${s.staff_account_id}/resend`, "POST", { expected_version: s.version }); return `New invitation for ${s.work_email}; the previous link no longer works. ${delivery(r.delivery_status)}`; });
  function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!removing) return;
    const id = `${removing.staff_account_id}:${removing.version}`, key = deleteKeys.current[id] ?? crypto.randomUUID(); deleteKeys.current[id] = key;
    void run(async () => { const r = await call(`/api/system/staff/${removing.staff_account_id}/delete`, "POST", { expected_version: removing.version, confirmation }, key);
      const name = removing.full_name; setRemoving(null); setConfirmation(""); return `${name} was removed (soft delete). ${r.revoked_session_count} Staff session(s) were signed out; their history is kept.`; });
  }
  const firstFilter = useRef(true);
  useEffect(() => { if (firstFilter.current) { firstFilter.current = false; return; } const t = setTimeout(() => void load(1, filters), 400); return () => clearTimeout(t); }, [filters]);
  function filter(event: FormEvent<HTMLFormElement>) { event.preventDefault(); }

  const fieldError = (name: string) => error?.field_errors?.[name] ? <small className="field-error" id={`err-${name}`}>{error.field_errors[name]}</small> : null;
  const pages = Math.max(1, Math.ceil(count / 20));
  return <section aria-label="Dony staff accounts" className="staff-accounts">
    <div aria-live="polite">{notice && <p className="staff-accounts-notice" role="status">{notice}</p>}
      {error && !editing && !removing && <p className="staff-accounts-error" role="alert">{error.message} <small>{error.code}{error.request_id ? ` · ${error.request_id}` : ""}</small></p>}</div>
    <form className="admin-filters tb-toolbar" onSubmit={filter} aria-label="Filter staff accounts">
      <label className="tb-search"><span className="tb-label">Search</span><input type="search" value={filters.q} maxLength={100} onChange={e => setFilters({ ...filters, q: e.target.value })} placeholder="Name or email" /></label>
      <label className="tb-chip tb-ico-users"><span className="tb-label">Role</span><select value={filters.role} onChange={e => setFilters({ ...filters, role: e.target.value })}><option value="">All roles</option>{Object.entries(roleLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label className="tb-chip tb-ico-flag"><span className="tb-label">Status</span><select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}><option value="">Current accounts</option>{["Invited", "Active", "Suspended", "Deleted"].map(v => <option key={v} value={v}>{v}</option>)}</select></label>
      <button type="button" className="filter-clear" disabled={!filters.q && !filters.role && !filters.status} onClick={() => setFilters({ role: "", status: "", q: "" })}>Clear filters</button>
      <Link className="admin-primary-link" href="/system/staff/new">Add employee</Link>
    </form>
    {rows === null ? <p role="status">Loading staff accounts…</p> : loadError ? <p role="alert">{loadError} <button type="button" onClick={() => void load()}>Retry</button></p> : rows.length === 0 ? <p className="admin-empty">No staff accounts match these filters.</p> :
      <div className="admin-table-wrap" role="region" aria-label="Staff accounts table" tabIndex={0}><table className="admin-table" data-cards>
        <thead><tr><th scope="col">Employee</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Open work</th><th scope="col">Actions</th></tr></thead>
        <tbody>{rows.map(s => { const work = total(s.open_work_counts), locked = s.status === "Deleted"; return <tr key={s.staff_account_id}>
          <td><strong>{s.full_name}</strong><br /><small>{s.work_email}</small></td>
          <td>{roleNames(s)}{s.last_active_system_admin && <><br /><small className="staff-accounts-guard">Last active System Admin</small></>}</td>
          <td><span className={`staff-accounts-status is-${s.status.toLowerCase()}`}>{s.status}</span>
            {s.status === "Invited" && s.invitation && <><br /><small>{s.invitation.expired ? "Invitation expired" : `Expires ${when(s.invitation.expires_at)}`} · Email {s.invitation.delivery_status.toLowerCase()}</small></>}
            {s.deleted_at && <><br /><small>Removed {when(s.deleted_at)}</small></>}</td>
          <td>{work === 0 ? "None" : <ul className="staff-accounts-work">{Object.entries(s.open_work_counts).filter(([, v]) => Number(v) > 0).map(([k, v]) => <li key={k}>{v} {workLabel[k] ?? k}</li>)}</ul>}</td>
          <td><div className="staff-accounts-actions">{!locked && <button type="button" disabled={busy} onClick={() => { setError(null); setEditDirty(false); setEditing(s); }}>Edit</button>}
            {s.status === "Invited" && <button type="button" disabled={busy} onClick={() => resend(s)}>Resend invitation</button>}
            {s.status === "Active" && <button type="button" disabled={busy || s.last_active_system_admin || work > 0} title={s.last_active_system_admin ? "The last active System Admin cannot be suspended." : work > 0 ? "Reassign open work first." : undefined} onClick={() => setStatus(s, "Suspended")}>Suspend</button>}
            {s.status === "Suspended" && <button type="button" disabled={busy} onClick={() => setStatus(s, "Active")}>Reactivate</button>}
            {!locked && <button type="button" className="staff-accounts-danger" disabled={busy} onClick={() => { setError(null); setConfirmation(""); setRemoving(s); }}>Remove</button>}</div></td>
        </tr>; })}</tbody></table></div>}
    {rows && rows.length > 0 && <TableFooter page={page} pageSize={20} total={count} busy={busy} onPage={n => void load(n)} />}

    <UnsavedGuard dirty={!!editing&&editDirty}/>
    {editing && <div className="staff-accounts-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-heading"><form className="staff-accounts-card" onSubmit={save} onInput={() => setEditDirty(true)}>
      <h2 id="edit-heading">Edit {editing.full_name}</h2>
      <p className="admin-message">Changing the role or email signs the employee out of the Staff Portal. {editing.status === "Invited" && "For an invited employee, a role or email change cancels the pending link; resend the invitation afterwards."}</p>
      <label>Full name<input name="full_name" defaultValue={editing.full_name} required maxLength={100} autoFocus />{fieldError("full_name")}</label>
      <label>Work email<input name="work_email" type="email" defaultValue={editing.work_email} required maxLength={254} />{fieldError("work_email")}</label>
      <StaffRoleFields selected={rolesOf(editing)} keepSystemAdmin={editing.last_active_system_admin} />
      {fieldError("roles")}
      {error && <p className="staff-accounts-error" role="alert">{error.message}</p>}
      <div className="staff-accounts-actions"><button className="staff-accounts-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button><button type="button" onClick={() => setEditing(null)}>Cancel</button></div>
    </form></div>}

    {removing && <div className="staff-accounts-dialog" role="dialog" aria-modal="true" aria-labelledby="remove-heading"><form className="staff-accounts-card" onSubmit={remove}>
      <h2 id="remove-heading">Remove {removing.full_name}?</h2>
      <p><strong>{removing.work_email}</strong> · {roleNames(removing)} · {removing.status}</p>
      {removing.last_active_system_admin ? <p className="staff-accounts-error">This is the last active System Admin and cannot be removed.</p>
        : total(removing.open_work_counts) > 0 ? <><p className="staff-accounts-error">This employee still has open work. Reassign or resolve it first:</p><ul className="staff-accounts-work">{Object.entries(removing.open_work_counts).filter(([, v]) => Number(v) > 0).map(([k, v]) => <li key={k}>{v} {workLabel[k] ?? k}</li>)}</ul></>
        : <><p>This is a soft delete: the employee is signed out and can no longer use the Staff Portal. Their past orders, notes and audit history stay. It cannot be undone; a removed email cannot be invited again.</p>
          <label>Type the work email to confirm<input autoFocus value={confirmation} onChange={e => setConfirmation(e.target.value)} autoComplete="off" required maxLength={254} />{fieldError("confirmation")}</label></>}
      {error && <p className="staff-accounts-error" role="alert">{error.message}</p>}
      <div className="staff-accounts-actions">{!removing.last_active_system_admin && total(removing.open_work_counts) === 0 &&
        <button className="staff-accounts-danger" disabled={busy || confirmation.trim().toLowerCase() !== removing.work_email}>{busy ? "Removing…" : "Remove employee"}</button>}
        <button type="button" onClick={() => setRemoving(null)}>Cancel</button></div>
    </form></div>}
  </section>;
}
