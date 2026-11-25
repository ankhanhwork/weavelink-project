"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { call, delivery, type ApiError } from "../staff-actions";
import { StaffRoleFields } from "../role-fields";

export function InviteEmployee() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const [existingAccount, setExistingAccount] = useState("");
  const attempt = useRef({ payload: "", key: "" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || notice) return;
    const fields = new FormData(event.currentTarget);
    const data = { full_name: fields.get("full_name"), work_email: fields.get("work_email"), roles: fields.getAll("roles") };
    const payload = JSON.stringify(data);
    if (attempt.current.payload !== payload) attempt.current = { payload, key: crypto.randomUUID() };
    setBusy(true);
    setError(null);
    setExistingAccount("");
    try {
      const result = await call("/api/system/staff", "POST", data, attempt.current.key);
      setNotice(delivery(result.delivery_status));
    } catch (error) {
      const failure = error instanceof Error ? { code: "UNAVAILABLE", message: "Request failed. Try again.", field_errors: {}, request_id: "" } : error as ApiError;
      setError(failure);
      if (failure.code === "DUPLICATE_STAFF") setExistingAccount(String(data.work_email ?? "").trim());
    } finally { setBusy(false); }
  }

  if (notice) return <section className="staff-accounts-card"><p role="status">{notice}</p><Link href="/system/staff">Back to staff accounts</Link></section>;
  return <form className="staff-accounts-card staff-invite-form" onSubmit={submit}>
    <div className="staff-invite-section">
      <h2>Employee details</h2>
      <div className="staff-invite-details">
        <label>Full name<input name="full_name" autoComplete="name" required maxLength={100} disabled={busy} />{error?.field_errors.full_name}</label>
        <label>Work email<input name="work_email" autoComplete="email" type="email" required maxLength={254} disabled={busy} />{error?.field_errors.work_email}</label>
      </div>
    </div>
    <div className="staff-invite-section">
      <StaffRoleFields />
      {error?.field_errors.roles && <p role="alert" className="field-error">{error.field_errors.roles}</p>}
    </div>
    {error && <div className="staff-accounts-error" role="alert">
      <p>{error.message}</p>
      {existingAccount ? <Link href={`/system/staff?${new URLSearchParams({ q: existingAccount })}`}>Open existing staff account</Link> :
        <small>{error.code}{error.request_id && ` · ${error.request_id}`}</small>}
    </div>}
    <div className="staff-accounts-actions staff-invite-footer">
      <small>Invitation links expire after 24 hours.</small>
      <Link className="staff-order-outline" href="/system/staff">Cancel</Link>
      <button className="staff-accounts-primary" disabled={busy}>{busy ? "Sending…" : "Send invitation"}</button>
    </div>
  </form>;
}
