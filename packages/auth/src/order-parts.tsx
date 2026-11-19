import type { ReactNode } from "react";

// Presentational pieces shared by the customer and staff order pages. They hold no business rules:
// callers compute the current step, amounts and banner text from the server data.

export function OrderStepper({ steps, current, cancelled = false, className }: { steps: readonly (readonly [string, string])[]; current: number; cancelled?: boolean; className: string }) {
  return (
    <ol className={className} aria-label="Order progress">
      {steps.map(([key, text], i) => (
        <li key={key} className={i < current ? "is-done" : i === current ? (cancelled ? "is-stopped" : "is-current") : ""} aria-current={i === current ? "step" : undefined}>
          <b>{i < current ? "✓" : i + 1}</b><span>{text}</span>
        </li>
      ))}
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
