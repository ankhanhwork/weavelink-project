"use client";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { UnsavedGuard } from "@weavelink/auth/unsaved-guard";

type Values = { shipping_vnd:number; design_service_fee_vnd: number; company_phone: string | null; company_address: string | null };
type Config = { version: number; values: Values; activated_at: string; activated_by: string | null; providers: { key: string; label: string; status: string }[];
  policies: { policy_version: string; flexible_incentive: string; waiting: string }; backup: { available: boolean; reason: string } };
type ApiError = { code: string; message: string; field_errors: Record<string, string>; request_id: string };
const when = (v: string) => new Date(v).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });


export function Configuration() {
  const [config, setConfig] = useState<Config | null>(null), [loadError, setLoadError] = useState(""), [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null), [notice, setNotice] = useState("");
  // Saving needs the current password, so leaving offers Discard or Stay (no one-step Save & leave).
  const [dirty, setDirty] = useState(false);
  async function load() {
    setLoadError("");
    try { const r = await fetch("/api/system/configuration", { cache: "no-store" }), b = await r.json(); if (!r.ok) throw new Error(b.error?.message); setConfig(b); }
    catch (e) { setLoadError(e instanceof Error && e.message ? e.message : "Configuration is unavailable."); }
  }
  useEffect(() => { void load(); }, []);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!config || busy) return;
    const form = event.currentTarget, data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setBusy(true); setError(null); setNotice("");
    try {
      const r = await fetch("/api/system/configuration", { method: "PUT", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expected_version: config.version, current_password: data.current_password,
        values: { shipping_vnd:Number(data.shipping_vnd),
          ...Object.fromEntries(["smtp","vnpay"].flatMap<[string,string|null]>(provider=>{
            const key=provider+"_secret_reference";
            return data["clear_"+key]?[[key,null]]:data[key]?.trim()?[[key,data[key].trim()]]:[];
          })), design_service_fee_vnd: Number(data.design_service_fee_vnd), company_phone: data.company_phone, company_address: data.company_address } }) });
      const b = await r.json();
      if (!r.ok) { setError(b.error); if (b.error?.code === "VERSION_CONFLICT") await load(); return; }
      (form.elements.namedItem("current_password") as HTMLInputElement).value = ""; setDirty(false);
      setNotice(b.version === config.version ? "No changes to save." : `Saved as version ${b.version}. Sales Admins and System Admins were notified.`);
      await load();
    } catch { setError({ code: "UNAVAILABLE", message: "Saving failed. Try again.", field_errors: {}, request_id: "" }); } finally { setBusy(false); }
  }
  const fieldError = (name: string) => error?.field_errors?.[name] ? <small className="field-error" id={`err-${name}`}>{error.field_errors[name]}</small> : null;
  if (!config) return <p role={loadError ? "alert" : "status"}>{loadError || "Loading configuration…"} {loadError && <button type="button" onClick={() => void load()}>Retry</button>}</p>;
  const v = config.values;
  return <section className="staff-accounts" aria-label="System configuration">
    <p className="admin-message">Active version <strong>{config.version}</strong> · activated {when(config.activated_at)}{config.activated_by ? ` by ${config.activated_by}` : " (initial values)"}</p>
    <UnsavedGuard dirty={dirty}/><form className="staff-accounts-card" onSubmit={save} onInput={e=>{if((e.target as HTMLInputElement).name!=="current_password")setDirty(true);}} key={config.version}>
      <h2>Editable settings</h2>
      <label>Suggested Complex design fee (VND)<input name="design_service_fee_vnd" type="number" min={1} max={9999999999} step={1} required defaultValue={v.design_service_fee_vnd} aria-describedby="help-fee err-design_service_fee_vnd" />
        <small id="help-fee">Pre-fills the Sales Admin fee prompt for new Complex assessments. Simple requests stay 0 VND; existing proposals and accepted fees never change.</small>{fieldError("design_service_fee_vnd")}</label>
      <label>Public phone number<input name="company_phone" inputMode="tel" maxLength={20} defaultValue={v.company_phone ?? ""} aria-describedby="help-phone err-company_phone" />
        <small id="help-phone">Shown on the Storefront contact page and footer. Leave empty to hide it.</small>{fieldError("company_phone")}</label>
      <label>Public address<input name="company_address" maxLength={250} defaultValue={v.company_address ?? ""} aria-describedby="help-address err-company_address" />
        <small id="help-address">Shown on the Storefront contact page and footer. Leave empty to hide it.</small>{fieldError("company_address")}</label>
      <label>Shipping per new quote (VND)<input name="shipping_vnd" type="number" min="0" max="9999999999" step="1" required defaultValue={v.shipping_vnd} aria-invalid={!!error?.field_errors?.shipping_vnd} aria-describedby={error?.field_errors?.shipping_vnd?"err-shipping_vnd":undefined}/>{fieldError("shipping_vnd")}</label>
      {config.providers.map(provider=>{
        const key=provider.key+"_secret_reference";
        return <fieldset className="provider-reference" key={key}><legend>{provider.label}</legend><p>{provider.status}</p>
          <label>Replacement environment reference<input name={key} aria-invalid={!!error?.field_errors?.[key]} aria-describedby={error?.field_errors?.[key]?`err-${key}`:undefined} autoComplete="off" placeholder={`WEAVELINK_${provider.key.toUpperCase()}_REF_PRIMARY`}/></label>
          <label className="provider-remove"><input type="checkbox" name={"clear_"+key}/> Remove this reference</label>{fieldError(key)}
        </fieldset>;
      })}
      <label>Your current password<input name="current_password" type="password" autoComplete="current-password" required maxLength={128} aria-describedby="err-current_password" />{fieldError("current_password")}</label>
      <div aria-live="polite">{notice && <p className="staff-accounts-notice" role="status">{notice}</p>}
        {error && <p className="staff-accounts-error" role="alert">{error.message} <small>{error.code}{error.request_id ? ` · ${error.request_id}` : ""}</small></p>}</div>
      <div className="staff-accounts-actions"><button className="staff-accounts-primary" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button></div>
    </form>
    <div className="staff-accounts-card">
      <h2>Fixed policies (read-only)</h2>
      <dl className="system-facts">
        <dt>Production policy</dt><dd>{config.policies.policy_version}</dd>
        <dt>Flexible production incentive</dt><dd>{config.policies.flexible_incentive}</dd>
        <dt>Waiting and production time</dt><dd>{config.policies.waiting}</dd>
      </dl>
    </div>
    <div className="staff-accounts-card">
      <h2>Backup and restore</h2>
      <p>{config.backup.reason}</p>
    </div>
  </section>;
}
