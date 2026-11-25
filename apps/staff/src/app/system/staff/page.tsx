import { systemAdminGate } from "../gate";
import { StaffAccounts } from "./accounts";

export const dynamic = "force-dynamic";
export default async function StaffAccountsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const denied = await systemAdminGate("/system/staff");
  if (denied) return denied;
  const { q } = await searchParams;
  const initialSearch = typeof q === "string" ? q.trim().slice(0, 100) : "";
  return <main className="admin-products"><div className="admin-intro"><p className="admin-eyebrow">System / <strong>Staff accounts</strong></p><h1>Dony Staff Accounts</h1></div><StaffAccounts key={initialSearch} initialSearch={initialSearch} /></main>;
}
