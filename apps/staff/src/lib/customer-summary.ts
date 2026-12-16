// Customer CRM totals. Money is counted from settled payments, so pending or failed attempts never inflate spend.
export type SummaryOrder = { order_id: string; status: string; total_vnd: number | string; contract_total_vnd: number | string | null; created_at: string | Date };
export type SummaryPayment = { order_id: string; amount_vnd: number | string; status: string };
export type SummaryRefund = { order_id: string; amount_vnd: number | string; status: string };

const closed = new Set(["Completed", "Cancelled"]);
export const isActiveOrder = (status: string) => !closed.has(status);
// The signed contract total replaces the checkout total once a contract exists.
export const orderValue = (o: Pick<SummaryOrder, "total_vnd" | "contract_total_vnd">) => Number(o.contract_total_vnd ?? o.total_vnd);

export function paidByOrder(payments: SummaryPayment[], refunds: SummaryRefund[]) {
  const paid = new Map<string, number>();
  const add = (id: string, n: number) => paid.set(id, (paid.get(id) ?? 0) + n);
  for (const p of payments) if (p.status === "Succeeded") add(p.order_id, Number(p.amount_vnd));
  for (const r of refunds) if (r.status === "Succeeded") add(r.order_id, -Number(r.amount_vnd));
  return paid;
}

export function customerSummary(orders: SummaryOrder[], payments: SummaryPayment[], refunds: SummaryRefund[]) {
  const paid = paidByOrder(payments, refunds);
  const kept = orders.filter(o => o.status !== "Cancelled"), active = orders.filter(o => isActiveOrder(o.status));
  const lifetime = kept.reduce((sum, o) => sum + orderValue(o), 0);
  return {
    totalPaid: [...paid.values()].reduce((a, b) => a + b, 0),
    lifetimeValue: lifetime,
    averageOrder: kept.length ? Math.round(lifetime / kept.length) : 0,
    orderCount: kept.length,
    activeCount: active.length,
    cancelledCount: orders.length - kept.length,
    outstanding: active.reduce((sum, o) => sum + Math.max(0, orderValue(o) - (paid.get(o.order_id) ?? 0)), 0),
    lastOrderAt: orders.reduce<string | null>((last, o) => { const t = new Date(o.created_at).toISOString(); return !last || t > last ? t : last; }, null),
  };
}
