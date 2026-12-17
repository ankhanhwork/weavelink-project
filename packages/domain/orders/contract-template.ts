// MFG-09 FR-002/FR-006, BR-003; S44/S45: plain-text contract templates with allowlisted placeholders only.
// Values are filled on the server from the immutable order snapshot; templates never run code.
export const TEMPLATE_PLACEHOLDERS = [
  "order.id", "order.total_vnd", "order.merchandise_vnd", "order.shipping_vnd", "order.tax_vnd", "order.discount_vnd",
  "order.design_fee_vnd", "order.deposit_percent", "order.deposit_due_vnd", "order.balance_due_rule",
  "order.approved_sample_id", "order.design_version_id", "order.source_design_request_id",
  "customer.full_name", "buyer.legal_name", "buyer.tax_id", "buyer.type", "product.name", "shipping_address",
] as const;
export type TemplatePlaceholder = typeof TEMPLATE_PLACEHOLDERS[number];
export const TEMPLATE_NAME_MAX = 120, TEMPLATE_BODY_MAX = 16000;

const allowed = new Set<string>(TEMPLATE_PLACEHOLDERS);
const token = /\{\{\s*([^{}]*?)\s*\}\}/g;

/** Returns field errors; an empty object means the name and body may be saved. */
export function validateTemplate(name: unknown, body: unknown) {
  const errors: Record<string, string> = {};
  const n = typeof name === "string" ? name.trim() : "";
  if (n.length < 1 || n.length > TEMPLATE_NAME_MAX) errors.name = `Use 1–${TEMPLATE_NAME_MAX} characters.`;
  const b = typeof body === "string" ? body : "";
  if (b.trim().length < 1 || b.length > TEMPLATE_BODY_MAX) errors.template_body = `Use 1–${TEMPLATE_BODY_MAX} characters.`;
  // Plain text only: any tag-like markup is rejected rather than escaped, so nothing can execute in a preview or PDF.
  else if (/<\s*[a-z!/?]/i.test(b) || /javascript:/i.test(b)) errors.template_body = "Scripts and HTML are not allowed. Use plain text.";
  else {
    const unknown = [...b.matchAll(token)].map(m => m[1]).filter(p => !allowed.has(p));
    const stray = b.replace(token, "").match(/\{\{|\}\}/);
    if (unknown.length) errors.template_body = `Unknown placeholders: ${[...new Set(unknown)].map(p => `{{${p}}}`).join(", ")}.`;
    else if (stray) errors.template_body = "Close every placeholder as {{name}}.";
  }
  return errors;
}

export const templatePlaceholders = (body: string) => [...new Set([...body.matchAll(token)].map(m => m[1]))];

/** Fills a validated body; a missing value renders as an em dash instead of leaking the token. */
export function renderTemplate(body: string, values: Partial<Record<TemplatePlaceholder, string>>) {
  return body.replace(token, (_, p: string) => (allowed.has(p) ? values[p as TemplatePlaceholder] : undefined) || "—");
}
