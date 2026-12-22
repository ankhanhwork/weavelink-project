const sizeOrder = ["XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "4XL", "5XL"];
/** Quantities per size from smallest to largest: the database returns the JSON keys as L, M, S, XL. Other labels keep their place at the end. */
export function sizeEntries(quantities: Record<string, number>): [string, number][] {
  const rank = (size: string) => (sizeOrder.indexOf(size) + 1) || sizeOrder.length + 1;
  return Object.entries(quantities).sort(([a], [b]) => rank(a) - rank(b));
}
export const orderStates = [
  "AwaitingDigitalApproval",
  "DigitalDesignApproved",
  "SampleInPreparation",
  "SampleShipped",
  "PendingContract",
  "AwaitingDeposit",
  "Confirmed",
  "InProduction",
  "Shipped",
  "DeliveredAwaitingBalance",
  "Completed",
  "Cancelled",
] as const;

export type OrderState = typeof orderStates[number];

const nextState: Partial<Record<OrderState, OrderState>> = {
  AwaitingDigitalApproval: "DigitalDesignApproved",
  DigitalDesignApproved: "SampleInPreparation",
  SampleInPreparation: "SampleShipped",
  SampleShipped: "PendingContract",
  PendingContract: "AwaitingDeposit",
  AwaitingDeposit: "Confirmed",
  Confirmed: "InProduction",
  InProduction: "Shipped",
  Shipped: "DeliveredAwaitingBalance",
  DeliveredAwaitingBalance: "Completed",
};

export function canAdvanceOrder(from: OrderState, to: OrderState, evidence: {
  digitalApproval?: boolean;
  sampleStarted?: boolean;
  sampleDispatch?: boolean;
  approvedSample?: boolean;
  signedContract?: boolean;
  verifiedDeposit?: boolean;
  productionStart?: boolean;
  shipment?: boolean;
  verifiedReceipt?: boolean;
  settledBalance?: boolean;
  balanceDueVnd?: number;
} = {}) {
  if (nextState[from] !== to) return false;
  const gate: Partial<Record<OrderState, boolean>> = {
    AwaitingDigitalApproval: evidence.digitalApproval,
    DigitalDesignApproved: evidence.sampleStarted,
    SampleInPreparation: evidence.sampleDispatch,
    SampleShipped: evidence.approvedSample,
    PendingContract: evidence.signedContract,
    AwaitingDeposit: evidence.verifiedDeposit,
    Confirmed: evidence.productionStart,
    InProduction: evidence.shipment,
    Shipped: evidence.verifiedReceipt,
    DeliveredAwaitingBalance: evidence.settledBalance || evidence.balanceDueVnd === 0,
  };
  if (!gate[from]) return false;
  return true;
}

// MFG-07 US-2: cancellable until a human starts production; captured funds are refunded under MFG-06 BR-013.
export function canCancelOrder(state: OrderState) {
  return [
    "AwaitingDigitalApproval",
    "DigitalDesignApproved",
    "SampleInPreparation",
    "SampleShipped",
    "PendingContract",
    "AwaitingDeposit",
    "Confirmed",
  ].includes(state);
}

type Payment = {payment_attempt_id: string; status: string; amount_vnd: number | string; purpose?: string};
type Refund = {payment_attempt_id: string; status: string};
// Each captured payment is refunded in full once; only a failed refund may be retried.
export function refundsDue(payments: Payment[], refunds: Refund[]) {
  return payments.filter(p => p.status === "Succeeded" && p.purpose !== "SERVICE_FEE" && !refunds.some(r => r.payment_attempt_id === p.payment_attempt_id && r.status !== "Failed"))
    .map(p => ({payment_attempt_id: p.payment_attempt_id, amount_vnd: Number(p.amount_vnd)}));
}

export function depositDueVnd(totalVnd: number, percent: number) {
  if (!Number.isSafeInteger(totalVnd) || totalVnd < 0 || !Number.isInteger(percent) || percent < 0 || percent > 100) {
    throw new RangeError("Invalid contract total or deposit percentage.");
  }
  return Math.floor(totalVnd * percent / 100);
}

export function balanceDueVnd(totalVnd: number, acceptedDepositVnd: number, acceptedCreditVnd: number) {
  if (![totalVnd, acceptedDepositVnd, acceptedCreditVnd].every(Number.isSafeInteger) || totalVnd < 0 || acceptedDepositVnd < 0 || acceptedCreditVnd < 0) {
    throw new RangeError("Invalid order payment amounts.");
  }
  const balance = totalVnd - acceptedDepositVnd - acceptedCreditVnd;
  if (balance < 0) throw new RangeError("Accepted payments cannot exceed the contract total.");
  return balance;
}

// MFG-06 BR-007/BR-014: calendar-day timers measured from the stored timestamps (the scheduler uses the same intervals).
const DAY_MS = 86400000;
export const RECEIPT_AUTO_CONFIRM_DAYS = 3, BALANCE_DUE_DAYS = 7;
export const autoConfirmAt = (deliveryVerifiedAt: string | Date) => new Date(new Date(deliveryVerifiedAt).getTime() + RECEIPT_AUTO_CONFIRM_DAYS * DAY_MS).toISOString();
/** Overdue is a payment substate of DeliveredAwaitingBalance only; it never cancels or completes the order. */
export function balanceOverdue(o: { status?: unknown; balance_due_vnd?: unknown; balance_due_at?: unknown }, now: Date = new Date()) {
  return o.status === "DeliveredAwaitingBalance" && Number(o.balance_due_vnd ?? 0) > 0 && !!o.balance_due_at && now.getTime() >= new Date(String(o.balance_due_at)).getTime();
}

// Owner decision 2026-12-16: a physical sample is required (free) from 50 garments; below that it is optional and costs
// one garment at the smallest-tier price. The first revision (cycle 2) is free; each later revision adds one more fee.
// Owner decision 2026-12-20: from 50 garments a sample is required and free for every buyer type, and its fee is already
// inside the contract total (nothing is paid up front). Below 50 it is optional; a Customer who requests one pays a fee of
// 2 x the 10–49 tier price plus the order's material and print surcharges, added to the contract total (delivery is paid by
// the Customer). The fee is collected on its own only if the Customer cancels. The first revision is free.
export const SAMPLE_REQUIRED_FROM = 50;
export const sampleRequiredFrom = (_buyerType?: string) => SAMPLE_REQUIRED_FROM;
export const sampleFeeVnd = (smallTierVnd: number, surchargesVnd: number) => 2 * smallTierVnd + surchargesVnd;
// Cost of a free sample the Customer walks away from: one garment at the 10–49 price plus the same surcharges.
export const sampleCostVnd = (smallTierVnd: number, surchargesVnd: number) => smallTierVnd + surchargesVnd;
export type SampleChoice = "Required" | "Requested" | "Skipped";
export function sampleTerms(p: { quantity: number; buyerType: string; requested: boolean; garmentFeeVnd: number; revision: { choice: string; fee: number; cycle: number } | null }): { choice: SampleChoice; fee: number } {
  if (p.revision) return { choice: p.revision.choice as SampleChoice, fee: p.revision.fee + (p.revision.cycle >= 3 ? p.garmentFeeVnd : 0) };
  if (p.quantity >= sampleRequiredFrom(p.buyerType)) return { choice: "Required", fee: 0 };
  return p.requested ? { choice: "Requested", fee: p.garmentFeeVnd } : { choice: "Skipped", fee: 0 };
}
