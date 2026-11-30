import { headers } from "next/headers";
import Link from "next/link";
import { systemAdminGate } from "../gate";
import { customerStatuses, listCustomerAccounts } from "../../../lib/customer-accounts";

const path = "/system/customers";
const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });
type Params = Record<string, string | string[] | undefined>;

export default async function CustomerAccountsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const denied = await systemAdminGate(path);
  if (denied) return denied;
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 100).replaceAll("\0", "") : "";
  const status = customerStatuses.find(value => value === params.status) ?? "";
  const page = typeof params.page === "string" && /^[1-9]\d{0,3}$/.test(params.page) ? Number(params.page) : 1;
  const result = await listCustomerAccounts((await headers()).get("cookie"), search, status, page);
  if (!result) return <main className="admin-products"><h1>Access denied</h1><p>System Admin access is required.</p></main>;
  const href = (next: number) => `${path}?${new URLSearchParams({ q: search, status, page: String(next) })}`;

  return <main className="admin-products">
    <div className="admin-intro"><p className="admin-eyebrow">System / <strong>Customer accounts</strong></p><h1>Customer accounts</h1></div>
    <form className="admin-filters tb-toolbar" action={path} aria-label="Filter customer accounts">
      <label className="tb-search"><span className="tb-label">Search</span><input type="search" name="q" maxLength={100} defaultValue={search} placeholder="Name or email" /></label>
      <label className="tb-chip tb-ico-flag"><span className="tb-label">Status</span><select name="status" defaultValue={status}>
        <option value="">All statuses</option>
        {customerStatuses.map(value => <option key={value} value={value}>{value}</option>)}
      </select></label>
      <button type="submit" className="tb-apply">Apply filters</button>
      {(search || status) && <Link className="filter-clear" href={path}>Clear filters</Link>}
    </form>
    {result.accounts.length === 0 ? <p className="admin-empty">No customer accounts match these filters.</p> :
      <div className="admin-table-wrap" role="region" aria-label="Customer accounts table" tabIndex={0}>
        <table className="admin-table" data-cards>
          <thead><tr><th scope="col">Customer</th><th scope="col">Status</th><th scope="col">Registered</th><th scope="col">Email verified</th></tr></thead>
          <tbody>{result.accounts.map(account => <tr key={account.user_id}>
            <td><strong>{account.full_name ?? "Closed account"}</strong>{account.email && <><br /><small>{account.email}</small></>}</td>
            <td>{account.status}</td>
            <td>{date.format(account.created_at)}</td>
            <td>{account.verified_at ? date.format(account.verified_at) : "—"}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    {(page > 1 || result.hasMore) && <nav aria-label="Customer account pages">
      {page > 1 && <Link href={href(page - 1)}>Previous</Link>} <span>Page {page}</span> {result.hasMore && page < 9999 && <Link href={href(page + 1)}>Next</Link>}
    </nav>}
  </main>;
}
