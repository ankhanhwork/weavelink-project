import { systemAdminGate } from "../gate";
import { StaffAccounts } from "./accounts";

export const dynamic = "force-dynamic";
export default async function StaffAccountsPage() {
  const denied = await systemAdminGate("/system/staff");
  if (denied) return denied;
  return <main className="admin-products"><div className="admin-intro"><p className="admin-eyebrow">System / <strong>Staff accounts</strong></p><h1>Dony Staff Accounts</h1><p>Invite Dony employees, change their role or access, and remove accounts safely. Customers and buyer companies are never managed here.</p></div><StaffAccounts /></main>;
}
