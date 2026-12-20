import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { staffPageRequest } from "../lib/staff-page-access";
import { CustomerAccessError, customerProfile } from "../lib/customer-profile";
import { customerSummary, isActiveOrder, orderValue, paidByOrder } from "../lib/customer-summary";
import { StatusBadge } from "./staff-status-badge";
import { CustomerDesigns, type CustomerDesign } from "./customer-designs";

const day = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const vnd = (n: unknown) => `${Number(n ?? 0).toLocaleString("vi-VN")} ₫`;
const when = (v: unknown) => v ? day.format(new Date(v as string)) : "—";
const initials = (name: string) => name.trim().split(/\s+/).slice(-2).map(w => w[0]).join("").toUpperCase() || "?";
const BUYER: Record<string, string> = { BusinessBuyer: "B2B – Business Buyer", ResellerShop: "B2B2C – Reseller Shop", Individual: "B2C – Individual Buyer" };
const PURPOSE: Record<string, string> = { DEPOSIT: "Deposit", BALANCE: "Balance", DESIGN_FEE: "Design fee" };
type Row = Record<string, unknown>;


export async function CustomerProfile({ id, base }: { id: string; base: string }) {
  const request = await staffPageRequest(base);
  let data: Awaited<ReturnType<typeof customerProfile>>;
  try {
    data = await customerProfile(request.headers.get("cookie"), id);
  } catch (error) {
    if (error instanceof CustomerAccessError && error.code === "SIGN_IN") redirect(`/staff/login?return_to=${encodeURIComponent(`${base}/${id}`)}`);
    return <main className="admin-products"><h1>Customer</h1><p role="alert">{error instanceof CustomerAccessError ? "You cannot access customers." : "Customers are temporarily unavailable."}</p></main>;
  }
  if (!data) notFound();
  const { account, orders, payments, refunds, assignments, designs, requests }: { account: Row; orders: Row[]; payments: Row[]; refunds: Row[]; assignments: Row[]; designs: Row[]; requests: Row[] } = data;
  const s = customerSummary(orders as never, payments as never, refunds as never), paid = paidByOrder(payments as never, refunds as never);
  const active = orders.filter(o => isActiveOrder(String(o.status))), latest = orders[0];
  const name = String(account.full_name ?? "Closed account");
  const status = account.closed_at ? "Closed" : !account.active ? "Inactive" : account.verified_at ? "Verified" : "Pending verification";
  const manager = assignments.find(a => a.active);
  const designOrders = new Map<string, number>();
  for (const o of orders) if (o.design_id) designOrders.set(String(o.design_id), (designOrders.get(String(o.design_id)) ?? 0) + 1);
  const orderLink = (o: Row) => `/admin/orders/${o.order_id}`;
  const money = [
    ...payments.map(p => ({ key: String(p.payment_attempt_id), refund: false, amount: p.amount_vnd, label: PURPOSE[String(p.purpose)] ?? String(p.purpose), order: String(p.order_number), status: String(p.status), at: String(p.settled_at ?? p.created_at) })),
    ...refunds.map(r => ({ key: String(r.refund_id), refund: true, amount: r.amount_vnd, label: "Refund", order: String(r.order_number), status: String(r.status), at: String(r.requested_at) })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return <main className="admin-products cust-page">
    <div className="admin-intro"><p className="admin-eyebrow"><Link href={base}>Customers</Link> / <strong>{name}</strong></p></div>

    <header className="cust-hero">
      <span className="cust-avatar is-large" aria-hidden="true">{initials(name)}</span>
      <div className="cust-hero-main">
        <h1>{name}</h1>
        <p className="cust-hero-meta">
          {account.email ? <a href={`mailto:${account.email}`}>{String(account.email)}</a> : <span>—</span>}
          <StatusBadge status={status} />
          {latest?.buyer_type ? <span className="cust-chip">{BUYER[String(latest.buyer_type)] ?? String(latest.buyer_type)}</span> : null}
        </p>
        <dl className="cust-hero-facts">
          <div><dt>Customer since</dt><dd>{when(account.created_at)}</dd></div>
          <div><dt>Email verified</dt><dd>{when(account.verified_at)}</dd></div>
          <div><dt>Account manager</dt><dd>{manager ? String(manager.sales_name ?? "—") : "Not assigned"}</dd></div>
          <div><dt>Last order</dt><dd>{when(s.lastOrderAt)}</dd></div>
        </dl>
      </div>
    </header>

    <section className="cust-kpis" aria-label="Customer value">
      <div className="is-primary"><span>Total paid</span><strong>{vnd(s.totalPaid)}</strong><small>Settled payments minus refunds</small></div>
      <div><span>Lifetime order value</span><strong>{vnd(s.lifetimeValue)}</strong><small>Orders not cancelled</small></div>
      <div><span>Remaining to collect</span><strong>{vnd(s.outstanding)}</strong><small>On active orders</small></div>
      <div><span>Average order</span><strong>{vnd(s.averageOrder)}</strong><small><span>Orders</span> <b>{s.orderCount}</b> · <span>Cancelled</span> <b>{s.cancelledCount}</b></small></div>
    </section>

    <div className="cust-layout">
      <div className="cust-col">
        <section className="cust-card" aria-labelledby="cust-active">
          <header><h2 id="cust-active">Current orders</h2><span className="cust-count">{active.length}</span></header>
          {!active.length ? <p className="cust-empty">No order is in progress.</p> :
            <ul className="cust-orders">{active.slice(0, 6).map(o => {
              const value = orderValue(o as never), got = paid.get(String(o.order_id)) ?? 0, pct = value ? Math.min(100, Math.round(got / value * 100)) : 0;
              return <li key={String(o.order_id)}><Link href={orderLink(o)}>
                <div className="cust-order-top"><strong>{String(o.order_number)}</strong><StatusBadge status={String(o.status)} /></div>
                <p>{String(o.product_name_snapshot)}</p>
                <div className="cust-progress" role="img" aria-label={`${pct}%`}><span style={{ width: `${pct}%` }} /></div>
                <div className="cust-order-foot"><span>Paid</span><b>{vnd(got)} / {vnd(value)}</b><span className="cust-order-date">{when(o.created_at)}</span></div>
              </Link></li>;
            })}</ul>}
          {active.length > 6 ? <p className="cust-note"><span>Showing the 6 latest. See all orders in</span> <a href="#cust-history">Order history</a></p> : null}
        </section>

        <section className="cust-card" aria-labelledby="cust-designs">
          <header><h2 id="cust-designs">Designs</h2><span className="cust-count">{designs.length}</span></header>
          <CustomerDesigns customerId={id} designs={designs.map(d => ({ ...d, orders: designOrders.get(String(d.design_id)) ?? 0 })) as unknown as CustomerDesign[]} />
        </section>

        <section className="cust-card" aria-labelledby="cust-history">
          <header><h2 id="cust-history">Order history</h2><span className="cust-count">{orders.length}</span></header>
          {!orders.length ? <p className="cust-empty">This customer has not placed an order.</p> :
            <div className="admin-table-wrap cust-flat"><table className="admin-table">
              <thead><tr><th scope="col">Order</th><th scope="col">Product</th><th scope="col">Status</th><th scope="col">Value</th><th scope="col">Paid</th><th scope="col">Placed</th></tr></thead>
              <tbody>{orders.map(o => <tr key={String(o.order_id)}>
                <td><Link href={orderLink(o)}><strong>{String(o.order_number)}</strong></Link></td>
                <td>{String(o.product_name_snapshot)}{o.sku_snapshot ? <small>{String(o.sku_snapshot)}</small> : null}</td>
                <td><StatusBadge status={String(o.status)} /></td>
                <td>{vnd(orderValue(o as never))}</td>
                <td>{vnd(paid.get(String(o.order_id)) ?? 0)}</td>
                <td>{when(o.created_at)}</td>
              </tr>)}</tbody>
            </table></div>}
        </section>
      </div>

      <aside className="cust-col cust-side">
        <section className="cust-card" aria-labelledby="cust-contact">
          <header><h2 id="cust-contact">Contact &amp; billing</h2></header>
          {!latest ? <p className="cust-empty">Contact details appear after the first order.</p> :
            <dl className="cust-facts">
              {latest.buyer_legal_name ? <div><dt>Buyer</dt><dd>{String(latest.buyer_legal_name)}</dd></div> : null}
              {latest.buyer_tax_id ? <div><dt>Tax ID</dt><dd>{String(latest.buyer_tax_id)}</dd></div> : null}
              {latest.contact_phone ? <div><dt>Contact phone</dt><dd><a href={`tel:${latest.contact_phone}`}>{String(latest.contact_phone)}</a></dd></div> : null}
              {latest.contact_email ? <div><dt>Contact email</dt><dd><a href={`mailto:${latest.contact_email}`}>{String(latest.contact_email)}</a></dd></div> : null}
              <div><dt>Recipient</dt><dd>{String(latest.recipient_name ?? "—")}</dd></div>
              <div><dt>{latest.contact_phone ? "Recipient phone" : "Phone"}</dt><dd>{latest.phone ? <a href={`tel:${latest.phone}`}>{String(latest.phone)}</a> : "—"}</dd></div>
              <div><dt>Shipping address</dt><dd>{[latest.address_line, latest.ward, latest.province, latest.country].filter(Boolean).join(", ") || "—"}</dd></div>
              {latest.billing_address ? <div><dt>Billing address</dt><dd>{String(latest.billing_address)}</dd></div> : null}
            </dl>}
          {latest ? <p className="cust-note"><span>From the latest order:</span> <b>{String(latest.order_number)}</b></p> : null}
        </section>

        <section className="cust-card" aria-labelledby="cust-payments">
          <header><h2 id="cust-payments">Payments</h2><span className="cust-count">{money.length}</span></header>
          {!money.length ? <p className="cust-empty">No payment yet.</p> :
            <ul className="cust-list">{money.slice(0, 10).map(m => <li key={m.key}>
              <div><strong>{m.refund ? "−" : ""}{vnd(m.amount)}</strong><small>{m.label} · {m.order}</small></div>
              <div className="cust-list-end"><StatusBadge status={m.status} /><small>{when(m.at)}</small></div>
            </li>)}</ul>}
          {money.length > 10 ? <p className="cust-note">Showing the 10 latest payments and refunds.</p> : null}
        </section>

        <section className="cust-card" aria-labelledby="cust-requests">
          <header><h2 id="cust-requests">Design requests</h2><span className="cust-count">{requests.length}</span></header>
          {!requests.length ? <p className="cust-empty">No design request.</p> :
            <ul className="cust-list">{requests.map(r => <li key={String(r.design_request_id)}>
              <div><strong>{String(r.product_name)}</strong><small>{when(r.created_at)}{r.fee_vnd ? ` · ${vnd(r.fee_vnd)}` : ""}</small></div>
              <div className="cust-list-end"><StatusBadge status={String(r.state)} /></div>
            </li>)}</ul>}
        </section>

        <section className="cust-card" aria-labelledby="cust-team">
          <header><h2 id="cust-team">Account manager history</h2></header>
          {!assignments.length ? <p className="cust-empty">No Sales assignment yet.</p> :
            <ol className="cust-timeline">{assignments.map(a => <li key={String(a.assignment_id)} className={a.active ? "is-current" : ""}>
              <strong>{String(a.sales_name ?? "—")}</strong>
              <small>{when(a.assigned_at)} – {a.ended_at ? when(a.ended_at) : "Now"}</small>
            </li>)}</ol>}
        </section>
      </aside>
    </div>
  </main>;
}
