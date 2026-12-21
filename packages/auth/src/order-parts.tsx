import type { ReactNode } from "react";

// Presentational pieces shared by the customer and staff order pages. They hold no business rules:
// callers compute the current step, amounts and banner text from the server data.

export function OrderStepper({ steps, current, cancelled = false, className, skipped = [] }: { steps: readonly (readonly [string, string])[]; current: number; cancelled?: boolean; className: string; skipped?: readonly string[] }) {
  return (
    <ol className={className} aria-label="Order progress">
      {steps.map(([key, text], i) => {
        const skip = i < current && skipped.includes(key);
        return <li key={key} className={skip ? "is-done is-skipped" : i < current ? "is-done" : i === current ? (cancelled ? "is-stopped" : "is-current") : ""} aria-current={i === current ? "step" : undefined}>
          <b>{skip ? "–" : i < current ? "✓" : i + 1}</b><span>{text}{skip && <small>Skipped</small>}</span>
        </li>;
      })}
    </ol>
  );
}

export function MoneySummary({ rows, totalLabel, total, className }: { rows: readonly (readonly [string, string])[]; totalLabel: string; total: string; className: string }) {
  return (
    <dl className={className}>
      {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      <div className="is-total"><dt>{totalLabel}</dt><dd>{total}</dd></div>
    </dl>
  );
}

// The one thing the customer should do next (or wait for) in the current order state.
export function NextActionCard({ title, text, actions, tone }: { title: string; text: string; actions?: ReactNode; tone?: string }) {
  return (
    <section className={`order-banner${tone ? ` is-${tone}` : ""}`} aria-live="polite">
      <div><h2>{title}</h2><p>{text}</p></div>
      {actions && <div className="order-banner-actions">{actions}</div>}
    </section>
  );
}

export type OrderImage = { id?: string; url: string };
/** The image code shown to Customer and Staff, derived from the stored file. */
export const imageCode = (id: string) => `IMG-${id.slice(0, 8).toUpperCase()}`;
export type DesignSpecData = { material?: string | null; color?: string | null; print_method?: string | null; sides?: readonly string[] };
/** Fabric, colour, print method and print side as recorded with the design. Read-only everywhere. */
const CHANGED: Record<string, string> = { material: "Fabric", color: "Fabric colour", print_method: "Print method", sides: "Print side", front: "Front", back: "Back", logo: "Logo file" };
/** What the Customer changed on the order form, so the shop checks it before production. */
export function CustomerChanges({ changed }: { changed?: string[] | null }) {
  return changed?.length ? <p className="design-changes"><strong>Changed by the customer on the order form:</strong> {changed.map((key, i) => <span key={key}>{i ? ", " : ""}<span>{CHANGED[key] ?? key}</span></span>)}</p> : null;
}
export function DesignSpec({ spec }: { spec?: DesignSpecData | null }) {
  const rows: [string, string | null | undefined][] = [["Fabric", spec?.material], ["Fabric colour", spec?.color], ["Print method", spec?.print_method], ["Print side", spec?.sides && spec.sides.length > 1 ? "Both" : spec?.sides?.[0]]];
  if (!rows.some(([, value]) => value)) return null;
  return <dl className="design-spec">{rows.map(([name, value]) => value && <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}
/** The files of one order: garment front, garment back and logo(s), plus the technical drawing on the Staff side. */
export function DesignFiles({ front, back, logos, drawing, others = [], onReplace }: { onReplace?: (slot: string, file?: File) => void; front?: OrderImage | null; back?: OrderImage | null; logos: readonly OrderImage[]; drawing?: OrderImage | null; others?: readonly OrderImage[] }) {
  const files: [string, OrderImage | null | undefined][] = [["Front", front], ["Back", back], ...logos.map((logo): [string, OrderImage] => ["Logo file", logo]), ["Technical drawing", drawing], ...others.map((other): [string, OrderImage] => ["Other file", other])];
  return (
    <ul className="design-files">
      {files.map(([name, file], i) => file && (
        <li key={`${name}-${i}`}>
          <a href={file.url} target="_blank" rel="noreferrer"><img src={file.url} alt={name} loading="lazy" onError={e=>e.currentTarget.parentElement!.classList.add("is-file")} /></a>
          <span>{name}</span>
          {onReplace && (name === "Front" || name === "Back" || name === "Logo file") && <label className="design-replace">Replace<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { onReplace(name === "Logo file" ? `logo${logos.indexOf(file)}` : name.toLowerCase(), e.target.files?.[0]); e.target.value = ""; }} /></label>}
          {file.id && <code>{imageCode(file.id)}</code>}
        </li>
      ))}
    </ul>
  );
}
