// MFG-10 v5.0 Batch policy (owner decision 2026-12-17): pure rules shared by Storefront (S30) and Staff (S46).
// Every number below is a default; Staff edits them in Production planning > Settings and callers pass the saved BatchRules.
import {localDate} from "./planning.ts";

export type BatchRules = {
  targets: number[]; floorPercent: number; openDays: number; extensionWorkdays: number;
  signingWorkdays: number; sampleResponseWorkdays: number; maxSewingDays: number; holidays: string[];
  minOrders: number; customerSharePct: number;
  // Dony-side costs behind the Business value figures (spec MFG-10 §5.4).
  setupCostVnd: number; cuttingCostVnd: number; coordinationCostVnd: number; fabricSavingPct: number;
};
export const DEFAULT_RULES: BatchRules = { targets: [50, 100, 300], floorPercent: 70, openDays: 7, extensionWorkdays: 5, signingWorkdays: 1, sampleResponseWorkdays: 1, maxSewingDays: 5, holidays: [], minOrders: 3, customerSharePct: 60, setupCostVnd: 780_000, cuttingCostVnd: 250_000, coordinationCostVnd: 90_000, fabricSavingPct: 3 };
export type BatchTarget = number;
/** The customer keeps this share of the tier price gap between ordering alone and the batch target. */
export const sharedGap = (gapVnd: number, r: BatchRules = DEFAULT_RULES) => Math.round(gapVnd * r.customerSharePct / 100);
export const BATCH_TARGETS = DEFAULT_RULES.targets;
export const BATCH_MAX_ORDER = 299;

/** BR-004: floor = a share of the target (70% by default). */
export const batchFloor = (target: number, r: BatchRules = DEFAULT_RULES) => Math.ceil(target * r.floorPercent / 100);
/** BR-005: maximum = garments the profile sews in the allowed sewing days (5 by default). */
export const batchMaximum = (dailyCapacity: number, r: BatchRules = DEFAULT_RULES) => dailyCapacity * r.maxSewingDays;

/** BR-003/BR-005: targets an order may join — above its own quantity, within the profile maximum and the largest target. */
export function eligibleTargets(quantity: number, dailyCapacity: number, r: BatchRules = DEFAULT_RULES): BatchTarget[] {
  if (!Number.isSafeInteger(quantity) || quantity < 10 || quantity >= Math.max(...r.targets) || !(dailyCapacity > 0)) return [];
  return r.targets.filter(t => t > quantity && t <= batchMaximum(dailyCapacity, r));
}

const plusDays = (date: string, n: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const isWorking = (date: string, r: BatchRules) => { const day = new Date(`${date}T00:00:00Z`).getUTCDay(); return day !== 0 && day !== 6 && !r.holidays.includes(date); };
/** The nth working day after `date` (Monday–Friday, minus the saved holidays). */
export function nextWorking(date: string, n: number, r: BatchRules = DEFAULT_RULES) {
  let current = date, count = 0;
  for (;;) { current = plusDays(current, 1); if (isWorking(current, r) && ++count === n) return current; }
}

/** §5.3: delivery = T + signing working days + sewing days + finishing days. */
export function batchDelivery(closesOn: string, garments: number, dailyCapacity: number, finishingDays: number, r: BatchRules = DEFAULT_RULES) {
  const sewing = Math.max(1, Math.ceil(garments / dailyCapacity));
  return nextWorking(closesOn, r.signingWorkdays + sewing + Math.max(0, finishingDays), r);
}

/** Estimate before close: a batch that waits for its closing date closes the day after it. */
export const batchEstimate = (closesOn: string, garments: number, dailyCapacity: number, finishingDays: number, r: BatchRules = DEFAULT_RULES) => batchDelivery(plusDays(closesOn, 1), garments, dailyCapacity, finishingDays, r);

/** BR-005/BR-006: the estimated delivery when an order joins an open batch; null when it is too big, too late for the order,
 *  or pushes the batch past the earliest date already promised in it. `garments` and `earliest` include orders staff added. */
export function joinDelivery(b: { target: number; closes_on: string; garments: number; earliest: string | null }, quantity: number, neededBy: string | null, dailyCapacity: number, finishingDays: number, r: BatchRules = DEFAULT_RULES) {
  if (b.garments + quantity > batchMaximum(dailyCapacity, r)) return null;
  const eta = (n: number) => batchEstimate(b.closes_on, Math.max(b.target, n), dailyCapacity, finishingDays, r), after = eta(b.garments + quantity);
  if ((neededBy && after > neededBy) || (b.earliest && after > b.earliest && after > eta(b.garments))) return null;
  return after;
}

/** BR-006: latest closing date that still delivers by `neededBy`, within the open period after `today`; null when none fits. */
export function closingDate(today: string, neededBy: string, garments: number, dailyCapacity: number, finishingDays: number, r: BatchRules = DEFAULT_RULES) {
  for (let t = plusDays(today, r.openDays); t > today; t = plusDays(t, -1)) {
    if (batchEstimate(t, garments, dailyCapacity, finishingDays, r) <= neededBy) return t;
  }
  return null;
}

export type BatchStatus = "Open" | "Shortfall" | "Signing" | "Confirmed" | "Cancelled" | "Completed";
/** US-3/US-4: what a batch should do now. Ready counts only orders without a pending sample (BR-008).
 *  A short batch that fills up later closes too, while its members still receive in time. */
export function settleDecision(b: { status: BatchStatus; target: number; closes_on: string; ready: number; ready_orders: number; in_time?: boolean }, today: string, r: BatchRules = DEFAULT_RULES): "close" | "shortfall" | null {
  const enough = b.ready_orders >= r.minOrders;
  if (b.status === "Shortfall") return enough && b.ready >= batchFloor(b.target, r) && b.in_time ? "close" : null;
  if (b.status !== "Open") return null;
  if (b.ready >= b.target && enough) return "close";
  if (today > b.closes_on) return enough && b.ready >= batchFloor(b.target, r) ? "close" : "shortfall";
  return null;
}

/** BR-009: the signing window ends at the end of the next working day(s) after closing. */
export const signingDeadline = (closedOn: string, r: BatchRules = DEFAULT_RULES) => nextWorking(closedOn, r.signingWorkdays, r);

/** BR-009: a Customer always has the full window after receiving the contract, even when Dony makes it late. */
export const signBy = (deadline: string, contractOn: string | null, r: BatchRules = DEFAULT_RULES) => { const own = contractOn ? signingDeadline(contractOn, r) : deadline; return own > deadline ? own : deadline; };

/** MFG-06 owner decision 2026-12-17: a delivered sample must be answered by the end of the next working day (Asia/Ho_Chi_Minh). */
export const sampleResponseDue = (deliveredOn: string, r: BatchRules = DEFAULT_RULES) => `${nextWorking(deliveredOn, r.sampleResponseWorkdays, r)}T23:59:59+07:00`;

/** BR-009/US-3.4: a run is confirmed only after the signing window, at or above the floor. */
export function canConfirm(b: { status: BatchStatus; target: number; signing_deadline: string | null; signed: number; signed_orders: number }, today: string, r: BatchRules = DEFAULT_RULES) {
  return b.status === "Signing" && !!b.signing_deadline && today > b.signing_deadline && b.signed >= batchFloor(b.target, r) && b.signed_orders >= r.minOrders;
}

/** BR-011: one extension, only if every member still receives by their needed-by date. */
export function extendedClosing(closesOn: string, garments: number, dailyCapacity: number, finishingDays: number, earliestNeededBy: string, r: BatchRules = DEFAULT_RULES) {
  const t = nextWorking(closesOn, r.extensionWorkdays, r);
  return batchEstimate(t, garments, dailyCapacity, finishingDays, r) <= earliestNeededBy ? t : null;
}

export const today = () => localDate(new Date());

/** Owner decision 2026-12-27: the earliest needed-by date is 8 days ahead, or 12 when a sample is made first. */
export const earliestNeededBy = (sample: boolean, on = today()) => plusDays(on, sample ? 12 : 8);

export type LoneOrder = { order_id: string; order_number: string; quantity: number; key: string; due: string };
/** Paid orders outside any batch that could be sewn in this batch's run (owner decision 2026-12-22). Staff advice only:
 *  the Customer's price and due date do not change, and nothing is joined automatically. */
export function sewTogether(b: { key: string; status: string; closes_on: string; closed_on: string | null; daily: number; finishing: number; garments: number; committed?: number; maximum: number; earliest_needed_by: string | null }, orders: LoneOrder[], on: string, r: BatchRules = DEFAULT_RULES) {
  if (!["Open", "Signing", "Confirmed"].includes(b.status)) return [];
  const closed = b.closed_on ?? plusDays(b.closes_on, 1), from = closed > on ? closed : on;
  return orders.filter(o => o.key === b.key && b.garments + o.quantity <= b.maximum).map(o => {
    const run_delivery = batchDelivery(from, b.garments + o.quantity, b.daily, b.finishing, r);
    // A closed batch has an official date in its members' contracts: an added order must not add a sewing day to it.
    const days = (n: number) => Math.max(1, Math.ceil(n / b.daily));
    const delays_batch = !!b.closed_on && days(b.garments + o.quantity) > days(b.committed ?? b.garments);
    return { order_id: o.order_id, order_number: o.order_number, quantity: o.quantity, due: o.due, run_delivery, delays_batch, fits: !delays_batch && run_delivery <= o.due && (!b.earliest_needed_by || run_delivery <= b.earliest_needed_by) };
  });
}
