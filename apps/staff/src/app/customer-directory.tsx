import { withAuthConnection } from "@weavelink/auth/catalog-db";
import { readSessionToken, tokenHash } from "@weavelink/auth/security";
import { redirect } from "next/navigation";
import { staffPageRequest } from "../lib/staff-page-access";

type Customer = { id: string; name: string; email?: string; current?: boolean; history?: { from: string; to: string | null }[] };
const date = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

export async function CustomerDirectory({ title }: { title: string }) {
  const request = await staffPageRequest("/");
  const token = readSessionToken(request.headers.get("cookie"), "Staff");
  if (!token) redirect("/staff/login");
  let customers: Customer[];
  try {
    customers = await withAuthConnection(async client => {
      const result = await client.query("select app_private.staff_customer_directory($1) as customers", [tokenHash(token)]);
      return result.rows[0].customers;
    });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "28000") redirect("/staff/login");
    return <main className="admin-products"><h1>{title}</h1><p role="alert">{code === "42501" ? "You cannot access customers." : "Customers are temporarily unavailable."}</p></main>;
  }
  return <main className="admin-products">
    <h1>{title}</h1>
    {!customers.length && <p>No customers in your scope.</p>}
    <div className="data-table-wrap"><table className="data-table">
      <thead><tr><th>Name</th><th>Email</th><th>Assignment</th></tr></thead>
      <tbody>{customers.map(customer => <tr key={customer.id}><td>{customer.name}</td><td>{customer.email ?? "—"}</td>
        <td>{customer.history && <details><summary>{customer.current ? "Currently assigned" : "Previously assigned"}</summary>
          <ul>{customer.history.map((range, index) => <li key={index}>{date.format(new Date(range.from))} – {range.to ? date.format(new Date(range.to)) : "Open"}</li>)}</ul>
        </details>}</td></tr>)}</tbody>
    </table></div>
  </main>;
}
