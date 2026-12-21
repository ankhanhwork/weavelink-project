// Facts shown on a Sales Pipeline card (S27 section 3.6): one design badge by priority, and short ages.
export type CardFacts = { stage: string; order_id?: string | null; design_due_at?: string | null; design_readiness?: string | null; design_source?: string | null };

export function designBadge(c: CardFacts, now = Date.now()): { label: string; tone: "overdue" | "revision" | "review" | "ready" | "dony" | "customer" } | null {
  if (c.stage.startsWith("CLOSED_")) return null;
  if (c.design_due_at && Date.parse(c.design_due_at) < now) return { label: "Overdue", tone: "overdue" };
  if (c.order_id) return null; // an order already has its own status
  if (c.design_readiness === "RevisionNeeded") return { label: "Revision needed", tone: "revision" };
  if (c.design_readiness === "InReview") return { label: "In review", tone: "review" };
  if (c.design_readiness === "ReadyForQuotation") return { label: "Design ready", tone: "ready" };
  if (c.design_source === "DonySupportRequired") return { label: "Dony design", tone: "dony" };
  if (c.design_source === "CustomerProvided") return { label: "Customer design", tone: "customer" };
  return null;
}

/** Two-letter initials and a steady colour per name, for the round avatars on cards and in the Assign popup. */
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(-2).map(w => w[0]).join("").toUpperCase();
const AVATAR_COLOURS = ["#1f6f5c", "#5b3fa0", "#a15c1f", "#2756b3", "#8f2f4f", "#3b6b2c", "#0f6b7a", "#7a4b1a"];
export const avatarColour = (name: string) => AVATAR_COLOURS[[...name].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7) % AVATAR_COLOURS.length];

/** An open order whose customer has had no Sales owner for a day (owner decision 2026-12-21): the board flags it and lists it first. */
export const NO_SALES_AFTER_MS = 24 * 60 * 60 * 1000;
export function noSalesYet(c: { stage: string; order_id?: string | null; order_date?: string | null; owner_staff_id?: string | null; owner_name?: string | null }, now = Date.now()): boolean {
  if (!c.order_id || c.stage.startsWith("CLOSED_") || c.owner_staff_id || c.owner_name || !c.order_date) return false;
  return now - Date.parse(c.order_date) >= NO_SALES_AFTER_MS;
}

/** "5m", "3h" or "2d" since a timestamp; empty when unknown. */
export function age(ts: string | null | undefined, now = Date.now()): string {
  const ms = ts ? now - Date.parse(ts) : NaN;
  if (!Number.isFinite(ms)) return "";
  const m = Math.max(0, Math.floor(ms / 60000));
  return m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`;
}
