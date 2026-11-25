import { systemAdminGate } from "../../gate";
import { InviteEmployee } from "./invite-employee";
import Link from "next/link";

export default async function AddEmployeePage() {
  const denied = await systemAdminGate("/system/staff/new");
  if (denied) return denied;
  return <main className="admin-products staff-accounts staff-invite">
    <div className="admin-intro"><p className="admin-eyebrow">System / <Link href="/system/staff">Staff accounts</Link></p><h1>Add employee</h1></div>
    <InviteEmployee />
  </main>;
}
