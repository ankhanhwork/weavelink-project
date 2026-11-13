export type OrderFact = {
  id: string; customerId: string; productId: string; createdAt: string;
  completedAt: string | null; cancelledAt: string | null;
  contractTotalVnd: number; designFeeVnd: number;
};
export type PaymentFact = {
  id: string; orderId: string; amountVnd: number; settledAt: string; accepted: boolean;
};
export type RefundFact = {
  id: string; paymentId: string; amountVnd: number; designFeeVnd: number; settledAt: string;
};
type Period = { startAt: string; endAt: string; cutoff: string; productId?: string };
const time = (value: string) => {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) throw new Error('INVALID_FACT_TIME');
  return parsed;
};
const money = (value: number) => {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('INVALID_FACT_AMOUNT');
};
function distinct<T extends {id:string}>(facts: readonly T[]) {
  const result = new Map<string,T>();
  for (const fact of facts) {
    const previous = result.get(fact.id);
    if (previous && JSON.stringify(previous) !== JSON.stringify(fact)) throw new Error('CONFLICTING_FACT');
    result.set(fact.id, fact);
  }
  return result;
}

/** BR-001/002. Caller supplies complete, authorized facts pinned to one source snapshot.
 * Payments/refunds contain successful settlements only; accepted excludes late/duplicate receipts.
 */
export function overviewMetrics(period: Period, orderFacts: readonly OrderFact[], paymentFacts: readonly PaymentFact[], refundFacts: readonly RefundFact[]) {
  const start=time(period.startAt), end=time(period.endAt), cutoff=time(period.cutoff);
  if(start>=end || cutoff<start) throw new Error('INVALID_METRIC_PERIOD');
  const inPeriod=(value:string)=>time(value)>=start && time(value)<end && time(value)<=cutoff;
  const orders=distinct(orderFacts), payments=distinct(paymentFacts), refunds=distinct(refundFacts);
  const matches=(o:OrderFact)=>!period.productId || o.productId===period.productId;
  const result={revenueVnd:0,cashVnd:0,designFeeRevenueVnd:0,orders:0,cancellations:0,newCustomers:0};
  const firstOrders=new Map<string,OrderFact>();
  for(const o of orders.values()) {
    money(o.contractTotalVnd); money(o.designFeeVnd);
    if(o.designFeeVnd>o.contractTotalVnd) throw new Error('INVALID_FEE_COMPONENT');
    const created=time(o.createdAt);
    if(o.completedAt && time(o.completedAt)<created) throw new Error('INVALID_COMPLETION_TIME');
    if(o.cancelledAt && time(o.cancelledAt)<created) throw new Error('INVALID_CANCELLATION_TIME');
    if(created>cutoff) continue;
    const first=firstOrders.get(o.customerId);
    if(!first || created<time(first.createdAt) || (created===time(first.createdAt)&&o.id<first.id)) firstOrders.set(o.customerId,o);
    if(!matches(o)) continue;
    if(inPeriod(o.createdAt)) {
      result.orders++;
      if(o.cancelledAt && time(o.cancelledAt)<=cutoff) result.cancellations++;
    }
    if(o.completedAt && inPeriod(o.completedAt)) {
      result.revenueVnd+=o.contractTotalVnd;
      result.designFeeRevenueVnd+=o.designFeeVnd;
    }
  }
  for(const o of firstOrders.values()) if(matches(o)&&inPeriod(o.createdAt)) result.newCustomers++;
  for(const p of payments.values()) {
    money(p.amountVnd);
    const o=orders.get(p.orderId);
    if(!o) throw new Error('MISSING_ORDER_FACT');
    if(time(p.settledAt)<time(o.createdAt)) throw new Error('INVALID_SETTLEMENT_TIME');
    if(p.accepted && matches(o) && inPeriod(p.settledAt)) result.cashVnd+=p.amountVnd;
  }
  const refunded=new Map<string,number>();
  for(const r of refunds.values()) {
    money(r.amountVnd); money(r.designFeeVnd);
    const p=payments.get(r.paymentId);
    if(!p) throw new Error('MISSING_PAYMENT_FACT');
    const o=orders.get(p.orderId)!;
    if(r.designFeeVnd>r.amountVnd || time(r.settledAt)<time(p.settledAt)) throw new Error('INVALID_REFUND_FACT');
    const total=(refunded.get(p.id)??0)+r.amountVnd;
    if(total>p.amountVnd) throw new Error('EXCESS_REFUND');
    refunded.set(p.id,total);
    if(!p.accepted || !matches(o) || !inPeriod(r.settledAt)) continue;
    result.cashVnd-=r.amountVnd;
    if(o.completedAt && time(o.completedAt)<=time(r.settledAt)) {
      result.revenueVnd-=r.amountVnd;
      result.designFeeRevenueVnd-=r.designFeeVnd;
    }
  }
  if(!Object.values(result).every(Number.isSafeInteger)) throw new Error('METRIC_OVERFLOW');
  return result;
}

/** Daily rows reuse overviewMetrics so revenue/cash/fee series always sum to the period totals.
 * shortcut: one pass per day (≤366 days), upgrade to a single bucketed pass if fact counts grow large. */
export function dailyFinancials(window:{start_at:string;end_at_exclusive:string}, cutoff:string, orders:readonly OrderFact[], payments:readonly PaymentFact[], refunds:readonly RefundFact[]) {
  const end=time(window.end_at_exclusive), rows:{date:string;value:number;cash_collected_vnd:number;design_fee_revenue_vnd:number;currency:'VND'}[]=[];
  // Asia/Ho_Chi_Minh is a fixed UTC+07 offset, so local days are exact 24-hour steps from start_at.
  for(let day=time(window.start_at);day<end;day+=86400000) {
    if(day>time(cutoff)) break;
    const m=overviewMetrics({startAt:new Date(day).toISOString(),endAt:new Date(day+86400000).toISOString(),cutoff},orders,payments,refunds);
    rows.push({date:new Date(day+7*3600000).toISOString().slice(0,10),value:m.revenueVnd,cash_collected_vnd:m.cashVnd,design_fee_revenue_vnd:m.designFeeRevenueVnd,currency:'VND'});
  }
  const total=overviewMetrics({startAt:window.start_at,endAt:window.end_at_exclusive,cutoff},orders,payments,refunds);
  return {rows,totals:{revenue_vnd:total.revenueVnd,cash_vnd:total.cashVnd,design_fee_revenue_vnd:total.designFeeRevenueVnd}};
}
