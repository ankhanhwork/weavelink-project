"use client";
import { useState, type FormEvent } from "react";
import type { Lang } from "@weavelink/auth/language";
import { copy } from "../home/copy";

// The contact page is static (PRD SH-10), so the form stores nothing: it prepares an email in the visitor's own mail
// app, addressed to Dony's uniform desk, or to the export desk for export enquiries.
const EXPORT = 3;

export function ContactForm({ lang, uniformEmail, exportEmail, zalo }: { lang: Lang; uniformEmail: string; exportEmail: string; zalo: string }) {
  const t = copy(lang).contact;
  const [type, setType] = useState(0), [sent, setSent] = useState(false);
  const to = type === EXPORT ? exportEmail : uniformEmail;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget), v = (k: string) => String(d.get(k) ?? "").trim();
    const rows = [`${t.mail.name}: ${v("name")}`];
    if (v("company")) rows.push(`${t.mail.company}: ${v("company")}`);
    rows.push(`${t.mail.phone}: ${v("phone")}`);
    if (v("email")) rows.push(`${t.mail.email}: ${v("email")}`);
    rows.push(`${t.mail.type}: ${t.types[type]}`);
    const lines = [...rows, "", v("message")].join("\n");
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(t.mailSubject(t.types[type], v("name")))}&body=${encodeURIComponent(lines)}`;
    setSent(true);
  };

  const field = "h-11 w-full rounded-full border border-ink/15 bg-paper-alt px-5 text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-muted/70 focus:border-dony focus:shadow-[0_0_0_4px_#0000FE1f]";
  const label = "mb-1.5 block text-[13px] font-semibold text-ink";
  const chip = (on: boolean) => `min-h-9 rounded-full border px-3.5 text-[13px] font-semibold transition-[background-color,color,border-color,transform] duration-200 hover:-translate-y-px ${on ? "border-ink bg-ink text-paper" : "border-ink/15 bg-paper text-ink-muted hover:border-ink/40 hover:text-ink"}`;

  return <form onSubmit={submit} className="flex flex-col gap-4">
    <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
      <div><label htmlFor="c-name" className={label}>{t.name}</label><input id="c-name" name="name" required autoComplete="name" className={field} /></div>
      <div><label htmlFor="c-company" className={label}>{t.company} <span className="font-normal text-ink-muted">({t.optional})</span></label><input id="c-company" name="company" autoComplete="organization" className={field} /></div>
      <div><label htmlFor="c-phone" className={label}>{t.phoneField}</label><input id="c-phone" name="phone" type="tel" required autoComplete="tel" className={field} /></div>
      <div><label htmlFor="c-email" className={label}>{t.emailField} <span className="font-normal text-ink-muted">({t.optional})</span></label><input id="c-email" name="email" type="email" autoComplete="email" className={field} /></div>
    </div>
    <fieldset>
      <legend className={label}>{t.type}</legend>
      <div role="radiogroup" aria-label={t.type} className="flex flex-wrap gap-2">
        {t.types.map((x, i) => <button key={x} type="button" role="radio" aria-checked={type === i} onClick={() => setType(i)} className={chip(type === i)}>{x}</button>)}
      </div>
    </fieldset>
    <div><label htmlFor="c-message" className={label}>{t.message}</label><textarea id="c-message" name="message" required rows={3} placeholder={t.messageHint} className={`${field} h-auto resize-none rounded-3xl py-3.5 leading-relaxed`} /></div>
    <button type="submit" className="group mt-1 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-dony px-6 font-bold text-paper shadow-[0_14px_30px_-14px_#0000FE] transition-[background-color,transform,box-shadow] hover:-translate-y-0.5 hover:bg-dony-deep active:translate-y-0">
      {t.send} <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
    </button>
    <p role={sent ? "status" : undefined} className="text-xs leading-relaxed text-ink-muted">{t.sendNote(to)} {t.chat} <a href={zalo} target="_blank" rel="noreferrer" className="font-semibold text-dony underline-offset-4 hover:underline">{t.zalo} ↗</a></p>
  </form>;
}
