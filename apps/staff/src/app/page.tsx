import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { session } from "@weavelink/auth/server";

// The staff portal has no landing page: signed-in staff go to their workspace, everyone else to sign in.
export default async function Home() {
  const incoming = await headers();
  const response = await session(new Request("http://localhost/api/auth/session", { headers: { cookie: incoming.get("cookie") ?? "" } }), "Staff");
  const identity = response.ok ? await response.json() : null;
  if (identity?.capability === "SalesAdmin") redirect("/admin/pipeline");
  if (identity?.capability === "Sales") redirect("/consultant/pipeline");
  if (identity?.capability === "SystemAdmin") redirect("/system/staff");
  redirect("/staff/login");
}
