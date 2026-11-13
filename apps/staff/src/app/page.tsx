import { headers } from "next/headers";
import { session } from "@weavelink/auth/server";

export default async function Home() {
  const incoming = await headers();
  const response = await session(new Request("http://localhost/api/auth/session", { headers: { cookie: incoming.get("cookie") ?? "" } }), "Staff");
  const identity = response.ok ? await response.json() : null;
  return (
    <main className="staff-home">
      <p className="eyebrow">DONY · STAFF WORKSPACE</p>
      <h1>Good work starts here.</h1>
      <p>Manage customer orders, product information and design requests from one place.</p>
      {!identity && <a className="staff-home-action" href="/staff/login">Sign in to your workspace <span aria-hidden="true">→</span></a>}
      {identity?.capability === "SalesAdmin" && <nav aria-label="Staff workspace"><a href="/admin/pipeline">Sales pipeline <span aria-hidden="true">→</span></a><a href="/admin/products">Manage products <span aria-hidden="true">→</span></a><a href="/admin/design-requests">Design requests <span aria-hidden="true">→</span></a></nav>}
      {identity?.capability === "Sales" && <a className="staff-home-action" href="/consultant/pipeline">Open my Sales pipeline <span aria-hidden="true">→</span></a>}
      {identity?.capability === "SystemAdmin" && <a className="staff-home-action" href="/system/staff">Manage staff accounts <span aria-hidden="true">→</span></a>}
    </main>
  );
}
