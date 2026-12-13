import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { session } from "@weavelink/auth/server";

export async function staffPageRequest(path: string) {
  return new Request(new URL(path, "http://localhost"), { headers: { cookie: (await headers()).get("cookie") ?? "" } });
}

export async function salesPipelinePath() {
  const response = await session(await staffPageRequest("/api/auth/session"), "Staff");
  if (!response.ok) redirect("/staff/login");
  const { capability } = await response.json();
  if (capability === "Sales") return "/consultant/pipeline";
  if (capability === "SalesAdmin") return "/admin/pipeline";
  redirect("/");
}
