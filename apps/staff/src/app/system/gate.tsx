import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { session } from "@weavelink/auth/server";

/** Server-side System Admin gate for S48–S50: signed out → login with return path; other roles → Access denied. */
export async function systemAdminGate(path: string) {
  const incoming = await headers();
  const result = await session(new Request("http://localhost/api/auth/session", { headers: { cookie: incoming.get("cookie") ?? "" } }), "Staff");
  if (result.status === 401) redirect(`/staff/login?return_to=${encodeURIComponent(path)}`);
  if (!result.ok) return <main className="admin-products"><h1>Temporarily unavailable</h1><p>Please retry later.</p></main>;
  if (!(await result.json()).roles?.includes("SystemAdmin")) return <main className="admin-products"><h1>Access denied</h1><p>System Admin access is required.</p></main>;
  return null;
}
