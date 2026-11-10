// MFG-10 v4 classroom policy: calendar, capacity, incentive and modeled economics (spec §5.2–§5.4).
// Pure functions shared by Storefront (S31/S32) and Staff (S19/S46); they never approve or start production.
export const POLICY_VERSION = "MFG10-v4-demo";
const ZONE = "Asia/Ho_Chi_Minh";
const SETUP_VND = 390_000, COORDINATION_VND = 90_000, SETUP_HOURS = 6;
const ymd = /^\d{4}-\d{2}-\d{2}$/;

function parseDate(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  if (!ymd.test(date) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== date) throw new RangeError("Use a valid YYYY-MM-DD date.");
  return d;
}
const plusDays = (date: string, n: number) => { const d = parseDate(date); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const isWorkingDate = (date: string) => { const day = parseDate(date).getUTCDay(); return day !== 0 && day !== 6; };
// Asia/Ho_Chi_Minh has no daylight saving, so local midnight is always 17:00Z of the previous day.
const localMidnightUtc = (date: string) => new Date(`${date}T00:00:00+07:00`).toISOString();
export const localDate = (instant: string | Date) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(instant));

/** wd(d,k): the kth Monday–Friday date on or after d, k=1 inclusive. */
export function workingDate(date: string, k: number) {
  if (!Number.isSafeInteger(k) || k < 1) throw new RangeError("k must be a positive integer.");
  let current = date, count = 0;
  parseDate(date);
  for (;;) { if (isWorkingDate(current) && ++count === k) return current; current = plusDays(current, 1); }
}

/** BR-002 / §5.3 flexible readiness calendar, derived once production_ready_at is known. */
export function readinessCalendar(productionReadyAt: string | Date) {
  const day1 = workingDate(localDate(productionReadyAt), 1);
  const lastWaiting = workingDate(day1, 7), windowFirst = workingDate(day1, 8);
  const earliest = workingDate(windowFirst, 8), due = workingDate(windowFirst, 14);
  return {
    readiness_day_1: day1, last_waiting_date: lastWaiting, wait_end_exclusive_at: localMidnightUtc(plusDays(lastWaiting, 1)),
    production_window_first_date: windowFirst, earliest_completion_date: earliest, production_due_date: due,
    production_due_end_exclusive_at: localMidnightUtc(plusDays(due, 1)),
    waiting_workdays: 7, production_window_min_workdays: 8, production_window_max_workdays: 14, calendar_version: POLICY_VERSION,
  };
}

/** BR-005: quantity-only estimate at full saved capacity; an estimate beyond 14 workdays is infeasible, never clamped. */
export function capacityEstimate(quantity: number, dailyOutputCapacity: number) {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || !Number.isSafeInteger(dailyOutputCapacity) || dailyOutputCapacity < 1) throw new RangeError("Quantity and daily capacity must be positive integers.");
  const required = Math.ceil(quantity / dailyOutputCapacity), estimated = Math.max(8, required);
  return { required_workdays: required, estimated_production_workdays: estimated, feasible: estimated <= 14 };
}

/** BR-001: min(floor(merchandise_subtotal × 5%), 250000) in integer VND. */
export function flexibleIncentiveVnd(merchandiseSubtotalVnd: number) {
  if (!Number.isSafeInteger(merchandiseSubtotalVnd) || merchandiseSubtotalVnd < 0) throw new RangeError("Subtotal must be a nonnegative integer VND amount.");
  return Math.min(Math.floor(merchandiseSubtotalVnd * 5 / 100), 250_000);
}

type Run = { kind: "BaseRun" | "NewSewingGroup" | "Individual"; members: number; incentives: number[] };
/** BR-008: genuinely avoided sewing setups minus once-per-run coordination minus committed incentives. */
export function runEconomics(run: Run) {
  if (!Number.isSafeInteger(run.members) || run.members < 1 || (run.kind === "NewSewingGroup" && run.members < 2) || (run.kind === "Individual" && run.members !== 1)) throw new RangeError("Invalid run membership for its kind.");
  const avoided = run.kind === "Individual" ? 0 : run.members - 1;
  const gross = avoided * SETUP_VND, coordination = avoided > 0 ? COORDINATION_VND : 0;
  const incentives = run.incentives.reduce((n, v) => n + v, 0);
  return { avoided_setups: avoided, gross_vnd: gross, coordination_vnd: coordination, incentives_vnd: incentives, net_vnd: gross - coordination - incentives, avoided_labor_hours: avoided * SETUP_HOURS };
}
/** BR-009: programme modeled net over runs that actually reached production, including individual fallback. */
export function programmeEconomics(runs: Run[]) {
  const sum = runs.map(runEconomics).reduce((t, r) => ({ gross_vnd: t.gross_vnd + r.gross_vnd, coordination_vnd: t.coordination_vnd + r.coordination_vnd, incentives_vnd: t.incentives_vnd + r.incentives_vnd }), { gross_vnd: 0, coordination_vnd: 0, incentives_vnd: 0 });
  return { ...sum, net_vnd: sum.gross_vnd - sum.coordination_vnd - sum.incentives_vnd };
}

/** BR-004: flexible terms are offered only within the saved product threshold and a feasible saved capacity. */
export function flexibleEligible(p: { merge_enabled: boolean; min_order_quantity: number; small_order_max_quantity: number | null; quantity: number; daily_output_capacity: number | null; fitting_open_run: boolean }) {
  if (!p.merge_enabled || p.small_order_max_quantity === null || p.daily_output_capacity === null || p.fitting_open_run) return false;
  if (p.quantity < p.min_order_quantity || p.quantity > p.small_order_max_quantity) return false;
  return capacityEstimate(p.quantity, p.daily_output_capacity).feasible;
}

/** MFG-06 BR-012 with MFG-10 BR-001: total = merchandise − flexible discount + shipping + tax + design fee. */
export function quoteTotals(q: { merchandise_subtotal_vnd: number; shipping_vnd: number; tax_vnd: number; design_fee_vnd: number; merge_opt_in: boolean }) {
  const discount = q.merge_opt_in ? flexibleIncentiveVnd(q.merchandise_subtotal_vnd) : 0;
  return { merge_discount_vnd: discount, total_vnd: q.merchandise_subtotal_vnd - discount + q.shipping_vnd + q.tax_vnd + q.design_fee_vnd };
}
