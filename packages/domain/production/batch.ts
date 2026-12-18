// MFG-10 v5.0 Batch policy (owner decision 2026-12-17): pure rules shared by Storefront (S30) and Staff (S46).
import {localDate, workingDate} from "./planning.ts";

export const BATCH_TARGETS = [50, 100, 300] as const;
export type BatchTarget = (typeof BATCH_TARGETS)[number];
export const BATCH_MAX_ORDER = 299;
export const BATCH_OPEN_DAYS = 7;
export const BATCH_SEWING_DAYS_MAX = 5;

/** BR-004: floor = 70% of the target. */
export const batchFloor = (target: number) => Math.ceil(target * 0.7);
/** BR-005: maximum = garments the profile sews in 5 working days. */
export const batchMaximum = (dailyCapacity: number) => dailyCapacity * BATCH_SEWING_DAYS_MAX;

/** BR-003/BR-005: targets an order may join — above its own quantity and within the profile maximum. */
export function eligibleTargets(quantity: number, dailyCapacity: number): BatchTarget[] {
  if (!Number.isSafeInteger(quantity) || quantity < 10 || quantity > BATCH_MAX_ORDER || !(dailyCapacity > 0)) return [];
  return BATCH_TARGETS.filter(t => t > quantity && t <= batchMaximum(dailyCapacity));
}

const plusDays = (date: string, n: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const nextWorking = (date: string, n: number) => workingDate(plusDays(date, 1), n);

/** §5.3: delivery = T + 1 signing working day + sewing days + finishing days. */
export function batchDelivery(closesOn: string, garments: number, dailyCapacity: number, finishingDays: number) {
  const sewing = Math.max(1, Math.ceil(garments / dailyCapacity));
  return nextWorking(closesOn, 1 + sewing + Math.max(0, finishingDays));
}

/** BR-006: latest closing date that still delivers by `neededBy`, at most 7 days after `today`; null when none fits. */
export function closingDate(today: string, neededBy: string, garments: number, dailyCapacity: number, finishingDays: number) {
  for (let t = plusDays(today, BATCH_OPEN_DAYS); t > today; t = plusDays(t, -1)) {
    if (batchDelivery(t, garments, dailyCapacity, finishingDays) <= neededBy) return t;
  }
  return null;
}

export type BatchStatus = "Open" | "Shortfall" | "Signing" | "Confirmed" | "Cancelled" | "Completed";
/** US-3/US-4: what an open batch should do now. Ready counts only orders without a pending sample (BR-008). */
export function settleDecision(b: { status: BatchStatus; target: number; closes_on: string; ready: number }, today: string): "close" | "shortfall" | null {
  if (b.status !== "Open") return null;
  if (b.ready >= b.target) return "close";
  if (today > b.closes_on) return b.ready >= batchFloor(b.target) ? "close" : "shortfall";
  return null;
}

/** BR-009: the signing window ends at the end of the next working day after closing. */
export const signingDeadline = (closedOn: string) => nextWorking(closedOn, 1);

/** MFG-06 owner decision 2026-12-17: a delivered sample must be answered by the end of the next working day (Asia/Ho_Chi_Minh). */
export const sampleResponseDue = (deliveredOn: string) => `${nextWorking(deliveredOn, 1)}T23:59:59+07:00`;

/** BR-009/US-3.4: a run is confirmed only after the signing window, at or above the floor. */
export function canConfirm(b: { status: BatchStatus; target: number; signing_deadline: string | null; signed: number }, today: string) {
  return b.status === "Signing" && !!b.signing_deadline && today > b.signing_deadline && b.signed >= batchFloor(b.target);
}

/** BR-011: one extension of 5 working days, only if every member still receives by their needed-by date. */
export function extendedClosing(closesOn: string, garments: number, dailyCapacity: number, finishingDays: number, earliestNeededBy: string) {
  const t = nextWorking(closesOn, 5);
  return batchDelivery(t, garments, dailyCapacity, finishingDays) <= earliestNeededBy ? t : null;
}

export const today = () => localDate(new Date());
