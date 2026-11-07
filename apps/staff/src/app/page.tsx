import { headers } from "next/headers";
import { session } from "@weavelink/auth/server";

export default async function Home() {
  const incoming = await headers();
  const response = await session(new Request("http://localhost/api/auth/session", { headers: { cookie: incoming.get("cookie") ?? "" } }), "Staff");
  const identity = response.ok ? await response.json() : null;
  return (
    <main>
      <p className="eyebrow">WEAVELINK · DONY STAFF</p>
      <h1>Staff CRM</h1>
      <p>A dedicated workspace for the Dony team.</p>
      {identity?.capability === "SalesAdmin" && <p><a href="/admin/pipeline">Sales pipeline →</a></p>}
      {identity?.capability === "Sales" && <p><a href="/consultant/pipeline">My Sales pipeline →</a></p>}
      {identity?.capability === "SalesAdmin" && <p><a href="/admin/products">Manage products →</a></p>}
      {identity?.capability === "SalesAdmin" && <p><a href="/admin/design-requests">Review design requests →</a></p>}
      <p className="status">Order and operations tools are being built.</p>
    </main>
  );
}
