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

/** §5.3 ledger: allocate Q from `start` against the residual daily capacity left by already-approved runs on the same profile.
 *  Other runs are allocated first, in the order given (approval order), so a recommendation never re-books their slots. */
export function allocateRun(dailyOutputCapacity: number, others: { start: string; quantity: number }[], start: string, quantity: number) {
  if (!Number.isSafeInteger(dailyOutputCapacity) || dailyOutputCapacity < 1 || !Number.isSafeInteger(quantity) || quantity < 1) throw new RangeError("Capacity and quantity must be positive integers.");
  const used = new Map<string, number>();
  const take = (from: string, q: number) => {
    let date = workingDate(from, 1), remaining = q, first: string | null = null, last = date;
    for (let guard = 0; remaining > 0; guard++) {
      if (guard > 2000) throw new RangeError("Allocation does not converge.");
      const free = dailyOutputCapacity - (used.get(date) ?? 0);
      if (free > 0) { const n = Math.min(free, remaining); used.set(date, (used.get(date) ?? 0) + n); remaining -= n; first ??= date; last = date; }
      date = workingDate(plusDays(date, 1), 1);
    }
    return { first: first!, last };
  };
  for (const o of others) take(o.start, o.quantity);
  const run = take(start, quantity), from = workingDate(start, 1);
  let span = 1; for (let d = from; d !== run.last; d = workingDate(plusDays(d, 1), 1)) span++;
  return { first_date: run.first, finish_date: run.last, workday_span: span };
}

/** Owner decision 2026-11-10 (MFG-06 BR-011 MVP): standard production is committed 7 calendar days after the verified deposit. */
export const standardDueDate = (depositSettledAt: string | Date) => plusDays(localDate(depositSettledAt), 7);

/** Review item 3 (owner decision 2026-11-30): each capacity profile has N finishing working days (print, embroidery,
 *  QC) after sewing. The order is finished N working days after the sewing finish; N = 0 keeps the sewing finish. */
export const finishedDate = (sewingFinish: string, finishingWorkdays = 0) => finishingWorkdays > 0 ? workingDate(sewingFinish, finishingWorkdays + 1) : sewingFinish;
type Candidate = { order_id: string; quantity: number; flexible: boolean; incentive_vnd: number; profile_id: string | null; capacity: number | null; due_date: string; wait_end_exclusive_at: string | null; finishing_workdays?: number };
type RunInput = { batch_id: string; profile_id: string; kind?: "BaseRun" | "NewSewingGroup"; status: string; start: string; quantity: number; members: { order_id: string; due_date: string; flexible: boolean; incentive_vnd: number }[] };
/** FR-004 / BR-004…006: nonbinding recommendations. Existing ScheduledOpen runs first; then new flexible groups (≥2);
 *  standard orders without a fitting run keep their own committed schedule; flexible orders past the wait need Admin approval. */
export function recommend(input: { today: string; now: string; candidates: Candidate[]; runs: RunInput[] }) {
  const active = input.runs.filter(r => r.status !== "Completed");
  const excluded = input.candidates.filter(c => !c.profile_id || !c.capacity).map(c => ({ order_id: c.order_id, reason: "No shared capacity profile for this garment type and material." }));
  const ready = input.candidates.filter(c => c.profile_id && c.capacity);
  // A ScheduledOpen run whose start has passed would place new sewing in the past, so it is never offered.
  const additions = ready.flatMap(c => active.filter(r => r.status === "ScheduledOpen" && r.profile_id === c.profile_id && r.start >= input.today).flatMap(r => {
    const a = allocateRun(c.capacity!, active.filter(o => o.profile_id === r.profile_id && o.batch_id !== r.batch_id).map(o => ({ start: o.start, quantity: o.quantity })), r.start, r.quantity + c.quantity);
    if ([...r.members.map(m => m.due_date), c.due_date].some(d => finishedDate(a.finish_date, c.finishing_workdays) > d)) return [];
    return [{ batch_id: r.batch_id, order_id: c.order_id, finish_date: a.finish_date, workday_span: a.workday_span,
      economics: runEconomics({ kind: r.kind ?? "BaseRun", members: r.members.length + 1, incentives: [...r.members.map(m => m.incentive_vnd), c.incentive_vnd] }) }];
  }));
  const placed = new Set(additions.map(a => a.order_id)), start = workingDate(input.today, 1);
  const groups = [...new Set(ready.map(c => c.profile_id!))].flatMap(profile => {
    const pool = ready.filter(c => c.flexible && c.profile_id === profile && !placed.has(c.order_id)).sort((a, b) => a.due_date.localeCompare(b.due_date));
    const others = active.filter(r => r.profile_id === profile).map(r => ({ start: r.start, quantity: r.quantity }));
    const members: Candidate[] = []; let best: ReturnType<typeof allocateRun> | null = null;
    for (const c of pool) {
      const trial = [...members, c], a = allocateRun(c.capacity!, others, start, trial.reduce((n, m) => n + m.quantity, 0));
      if (Math.max(8, a.workday_span) <= 14 && trial.every(m => finishedDate(a.finish_date, c.finishing_workdays) <= m.due_date)) { members.push(c); best = a; }
    }
    if (members.length < 2 || !best) return [];
    const q = members.reduce((n, m) => n + m.quantity, 0);
    return [{ profile_id: profile, order_ids: members.map(m => m.order_id), start, quantity: q, first_date: best.first_date, finish_date: best.finish_date, workday_span: best.workday_span,
      required_workdays: Math.ceil(q / members[0].capacity!), estimated_production_workdays: Math.max(8, best.workday_span),
      economics: runEconomics({ kind: "NewSewingGroup", members: members.length, incentives: members.map(m => m.incentive_vnd) }) }];
  });
  return { additions, groups, excluded,
    standard_individual: ready.filter(c => !c.flexible && !placed.has(c.order_id)).map(c => c.order_id),
    approval_required: ready.filter(c => c.flexible && c.wait_end_exclusive_at && input.now >= c.wait_end_exclusive_at).map(c => c.order_id) };
}

/** BR-004: true when the quoted quantity could join a ScheduledOpen run on this profile without missing any existing member's date. */
/** Same rule as recommend(): a ScheduledOpen run whose start (Asia/Ho_Chi_Minh date) has passed is not an open run, so S31 and S46 agree. */
export function fitsOpenRun(dailyOutputCapacity: number, runs: { batch_id: string; status: string; start: string; quantity: number; min_due: string | null }[], quantity: number, today: string = localDate(new Date()), finishingWorkdays = 0) {
  // A run emptied by cancellations is no committed schedule, so it never suppresses flexible terms.
  return runs.some(r => r.status === "ScheduledOpen" && r.quantity > 0 && r.start >= today && (!r.min_due ||
    finishedDate(allocateRun(dailyOutputCapacity, runs.filter(o => o.batch_id !== r.batch_id && o.quantity > 0).map(o => ({ start: o.start, quantity: o.quantity })), r.start, r.quantity + quantity).finish_date, finishingWorkdays) <= r.min_due));
}

/** S46 §4 "Approval overdue / missed schedule": an approved plan that has not started is at risk when its
 *  scheduled start has passed, or when starting no earlier than today it would finish after a member's committed date.
 *  Read-only: the warning never moves dates, members or the promise. */
export function planRisk(p: { today: string; start: string | null; started: boolean; workdays: number; dues: string[]; finishing?: number }) {
  if (p.started || !p.dues.length || !Number.isSafeInteger(p.workdays) || p.workdays < 1) return null;
  const from = p.start && p.start > p.today ? p.start : p.today, finish = workingDate(from, p.workdays + (p.finishing ?? 0)), due = [...p.dues].sort()[0];
  if (finish > due) return { reason: "FinishAfterDue" as const, earliest_finish: finish, due_date: due };
  if (p.start && p.start < p.today) return { reason: "StartMissed" as const, earliest_finish: finish, due_date: due };
  return null;
}
