import "server-only";
import { withAuthConnection } from "@weavelink/auth/catalog-db";
import { readSessionToken, tokenHash } from "@weavelink/auth/security";

const statuses = ["Verified", "Pending verification", "Inactive", "Closed"] as const;
type Status = typeof statuses[number];
type CustomerAccount = {
  user_id: string; full_name: string | null; email: string | null; status: Status; created_at: Date; verified_at: Date | null;
};
export const customerStatuses = statuses;
export const customerPageSize = 20;

export async function listCustomerAccounts(cookie: string | null, search: string, status: Status | "", page: number) {
  const token = readSessionToken(cookie, "Staff");
  if (!token) return null;
  return withAuthConnection(async client => {
    const actor = await client.query("select 1 from app_private.resolve_session($1, 'Staff') s join app_private.staff_accounts a on a.user_id=s.user_id where 'SystemAdmin'=any(a.roles)", [tokenHash(token)]);
    if (!actor.rows.length) return null;
    const { rows } = await client.query<CustomerAccount>(
      `with customers as (
        select user_id, created_at, verified_at,
          case when closed_at is null then full_name end as full_name,
          case when closed_at is null then email end as email,
          case when closed_at is not null then 'Closed' when not active then 'Inactive'
            when verified_at is null then 'Pending verification' else 'Verified' end as status
        from app_private.users where customer_capability
      )
      select * from customers
      where ($1='' or strpos(lower(coalesce(full_name,'')),lower($1))>0 or strpos(lower(coalesce(email,'')),lower($1))>0)
        and ($2='' or status=$2)
      order by created_at desc, user_id desc limit $3 offset $4`,
      [search, status, customerPageSize + 1, (page - 1) * customerPageSize],
    );
    return { accounts: rows.slice(0, customerPageSize), hasMore: rows.length > customerPageSize };
  });
}
