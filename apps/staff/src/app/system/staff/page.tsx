import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { session } from "@weavelink/auth/server";
import { StaffAccounts } from "./accounts";

export const dynamic = "force-dynamic";
export default async function StaffAccountsPage() {
  const incoming = await headers();
  const result = await session(new Request("http://localhost/api/auth/session", { headers: { cookie: incoming.get("cookie") ?? "" } }), "Staff");
  if (result.status === 401) redirect("/staff/login?return_to=%2Fsystem%2Fstaff");
  if (!result.ok) return <main className="admin-products"><h1>Staff accounts unavailable</h1><p>Please retry later.</p></main>;
  if ((await result.json()).capability !== "SystemAdmin") return <main className="admin-products"><h1>Access denied</h1><p>System Admin access is required.</p></main>;
  return <main className="admin-products"><div className="admin-intro"><p className="admin-eyebrow">System / <strong>Staff accounts</strong></p><h1>Dony Staff Accounts</h1><p>Invite Dony employees, change their role or access, and remove accounts safely. Customers and buyer companies are never managed here.</p></div><StaffAccounts /></main>;
}
