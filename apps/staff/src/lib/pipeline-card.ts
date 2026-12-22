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

// What happens next on an open card and whose turn it is.
export type StepFacts = { stage: string; kind?: string; order_id?: string | null; order_status?: string | null; request_status?: string | null; merge_status?: string | null; design_readiness?: string | null; owner_staff_id?: string | null; owner_name?: string | null };
export type Step = { label: string; who: "dony" | "customer" };

const step = (who: Step["who"], label: string): Step => ({ who, label });
const ORDER_STEPS: Record<string, Step> = {
  AwaitingDigitalApproval: step("customer", "Approve the design"),
  DigitalDesignApproved: step("dony", "Start the sample"),
  SampleInPreparation: step("dony", "Finish the sample"),
  SampleShipped: step("customer", "Approve the sample"),
  PendingContract: step("dony", "Send the contract to sign"),
  AwaitingDeposit: step("customer", "Pay the deposit"),
  Confirmed: step("dony", "Start production"),
  InProduction: step("dony", "Finish production"),
  Shipped: step("customer", "Receive the delivery"),
  DeliveredAwaitingBalance: step("customer", "Pay the balance"),
};
const REQUEST_STEPS: Record<string, Step> = {
  Submitted: step("dony", "Assess the request"),
  UnderReview: step("dony", "Assess the request"),
  FeeProposed: step("customer", "Accept the design fee"),
  Approved: step("dony", "Assign a designer"),
  Assigned: step("dony", "Deliver the design"),
  InProgress: step("dony", "Deliver the design"),
  Delivered: step("customer", "Place the order"),
};

export function nextStep(c: StepFacts): Step | null {
  const { col } = place(c);
  if (col === "completed" || col === "lost") return null;
  const found = c.order_id
    ? c.order_status === "PendingContract" && c.merge_status === "Merging" ? step("customer", "Wait for the batch to fill") : ORDER_STEPS[c.order_status ?? ""]
    : REQUEST_STEPS[c.request_status ?? ""];
  const fallback = c.stage === "CONTACTED" ? step("dony", "Confirm the need")
    : c.stage === "PROPOSAL_QUOTATION" ? step("customer", "Place the order")
    : c.stage === "DESIGN_CONSULTATION" ? step("dony", c.design_readiness === "ReadyForQuotation" ? "Move to Quotation" : "Complete design and spec")
    : step("dony", "Contact the customer");
  if (!c.owner_staff_id && !c.owner_name) return step("dony", "Assign a Sales");
  return found ?? fallback;
}

// Board columns of the agreed mockup (2026-12-21). They are read from the stored stage and statuses; no one stores a column.
export const BOARD = [
  { key: "lead", label: "Lead", drop: "CONTACTED", subs: ["Not contacted", "Contacted"] },
  { key: "design", label: "Design", drop: "DESIGN_CONSULTATION", subs: ["To assess", "Designing", "Waiting for the customer"] },
  { key: "quote", label: "Quotation", drop: "PROPOSAL_QUOTATION", subs: ["No price requested yet", "Waiting for Dony to quote", "Quoted"] },
  { key: "closing", label: "Contract & deposit", drop: "SAMPLE_CONTRACT", subs: ["Sample", "Contract and deposit"] },
  { key: "production", label: "Production and delivery", drop: "SAMPLE_CONTRACT", subs: ["Production", "Delivering", "Awaiting payment"] },
  { key: "completed", label: "Completed", drop: "CLOSED_WON", subs: [] },
  { key: "lost", label: "Lost", drop: "CLOSED_LOST", subs: [] },
] as const;
export type ColumnKey = typeof BOARD[number]["key"];

const ORDER_PLACES: Record<string, [ColumnKey, string]> = {
  AwaitingDigitalApproval: ["closing", "Sample"], DigitalDesignApproved: ["closing", "Sample"],
  SampleInPreparation: ["closing", "Sample"], SampleShipped: ["closing", "Sample"],
  PendingContract: ["closing", "Contract and deposit"], AwaitingDeposit: ["closing", "Contract and deposit"],
  Confirmed: ["production", "Production"], InProduction: ["production", "Production"], Shipped: ["production", "Delivering"],
  DeliveredAwaitingBalance: ["production", "Awaiting payment"], Completed: ["completed", ""],
  // A cancelled order is lost even when its deposit was paid (owner decision 2026-12-21).
  Cancelled: ["lost", ""],
};
const at = (col: ColumnKey, sub = "") => ({ col, sub });

export function place(c: StepFacts): { col: ColumnKey; sub: string } {
  if (c.order_id) {
    const found = ORDER_PLACES[c.order_status ?? ""];
    if (found) return at(...found);
  }
  if (c.stage === "CLOSED_LOST") return at("lost");
  if (c.stage === "CLOSED_WON") return at("completed");
  // Design service work sits in Design, whatever the lead's stored stage is.
  if (c.request_status === "Submitted" || c.request_status === "UnderReview") return at("design", "To assess");
  if (c.request_status === "FeeProposed") return at("design", "Waiting for the customer");
  if (c.request_status === "Approved" || c.request_status === "Assigned" || c.request_status === "InProgress") return at("design", "Designing");
  if (c.request_status === "Delivered" || c.stage === "PROPOSAL_QUOTATION") return at("quote", "No price requested yet");
  if (c.stage === "DESIGN_CONSULTATION") return at("design", "Designing");
  return at("lead", c.stage === "CONTACTED" ? "Contacted" : "Not contacted");
}
