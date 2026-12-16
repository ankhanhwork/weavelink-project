import { withAuthConnection } from "@weavelink/auth/catalog-db";
import { readSessionToken, tokenHash } from "@weavelink/auth/security";
import Link from "next/link";
import { redirect } from "next/navigation";
import { staffPageRequest } from "../lib/staff-page-access";
import { customerDirectoryTotals } from "../lib/customer-profile";

type Customer = { id: string; name: string; email?: string; current?: boolean; history?: { from: string; to: string | null }[] };
const date = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const vnd = (n: number) => `${n.toLocaleString("vi-VN")} ₫`;
const initials = (name: string) => name.trim().split(/\s+/).slice(-2).map(w => w[0]).join("").toUpperCase() || "?";

export async function CustomerDirectory({ title, base, query }: { title: string; base: string; query?: string }) {
  const request = await staffPageRequest("/");
  const cookie = request.headers.get("cookie");
  const token = readSessionToken(cookie, "Staff");
  if (!token) redirect("/staff/login");
  let customers: Customer[], totals: Awaited<ReturnType<typeof customerDirectoryTotals>>["totals"];
  try {
    customers = await withAuthConnection(async client => {
      const result = await client.query("select app_private.staff_customer_directory($1) as customers", [tokenHash(token)]);
      return result.rows[0].customers;
    });
    ({ totals } = await customerDirectoryTotals(cookie));
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "28000" || (error as Error).message === "SIGN_IN") redirect("/staff/login");
    return <main className="admin-products"><h1>{title}</h1><p role="alert">{code === "42501" ? "You cannot access customers." : "Customers are temporarily unavailable."}</p></main>;
  }
  const q = (query ?? "").trim().slice(0, 100);
  // shortcut: the directory is filtered in memory because it returns every customer in scope; page it in SQL once it grows past a few thousand rows.
  const shown = q ? customers.filter(c => `${c.name} ${c.email ?? ""}`.toLowerCase().includes(q.toLowerCase())) : customers;
  const withOrders = customers.filter(c => totals.get(c.id)?.orders).length;
  return <main className="admin-products cust-page">
    <div className="admin-intro"><p className="admin-eyebrow">CRM / <strong>Customers</strong></p><h1>{title}</h1><p>Open a customer to see orders, spend, designs and account history.</p></div>
    <div className="cust-stats" aria-label="Customer overview">
      <div><span>Customers</span><strong>{customers.length}</strong></div>
      <div><span>With orders</span><strong>{withOrders}</strong></div>
      <div><span>Active orders</span><strong>{[...totals.values()].reduce((a, t) => a + t.active, 0)}</strong></div>
      <div><span>Total paid</span><strong>{vnd([...totals.values()].reduce((a, t) => a + t.paid, 0))}</strong></div>
    </div>
    <form className="admin-filters tb-toolbar" action={base} aria-label="Search customers">
      <label className="tb-search"><span className="tb-label">Search</span><input type="search" name="q" maxLength={100} defaultValue={q} placeholder="Name or email" /></label>
      <button type="submit" className="tb-apply">Search</button>
      {q && <Link className="filter-clear" href={base}>Clear filters</Link>}
    </form>
    {!shown.length ? <p className="admin-empty">{customers.length ? "No customers match this search." : "No customers in your scope."}</p> :
      <div className="admin-table-wrap" role="region" aria-label="Customers table" tabIndex={0}>
        <table className="admin-table cust-table">
          <thead><tr><th scope="col">Customer</th><th scope="col">Orders</th><th scope="col">Active</th><th scope="col">Total paid</th><th scope="col">Last order</th><th scope="col">Assignment</th></tr></thead>
          <tbody>{shown.map(customer => {
            const t = totals.get(customer.id), open = customer.current !== false;
            return <tr key={customer.id}>
              <td>{open ? <Link className="cust-name" href={`${base}/${customer.id}`}><span className="cust-avatar" aria-hidden="true">{initials(customer.name)}</span><span><strong>{customer.name}</strong><small>{customer.email ?? "—"}</small></span></Link>
                : <span className="cust-name"><span className="cust-avatar" aria-hidden="true">{initials(customer.name)}</span><span><strong>{customer.name}</strong><small>{customer.email ?? "—"}</small></span></span>}</td>
              <td>{t?.orders ?? 0}</td>
              <td>{t?.active ? <span className="status-badge tone-flow">{t.active}</span> : "0"}</td>
              <td>{t ? vnd(t.paid) : "—"}</td>
              <td>{t?.lastOrderAt ? date.format(new Date(t.lastOrderAt)) : "—"}</td>
              <td>{customer.history ? <details><summary>{customer.current ? "Currently assigned" : "Previously assigned"}</summary>
                <ul>{customer.history.map((range, index) => <li key={index}>{date.format(new Date(range.from))} – {range.to ? date.format(new Date(range.to)) : "Open"}</li>)}</ul>
              </details> : "—"}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>}
  </main>;
}
