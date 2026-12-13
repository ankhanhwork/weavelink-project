import { redirect } from "next/navigation";
import { salesPipelinePath } from "../../../lib/staff-page-access";

export default async function Page({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams({ view: "list" });
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string" && ["q", "status", "from", "to", "product", "customer", "page"].includes(key)) params.set(key === "status" ? "order_status" : key === "customer" ? "q" : key, value);
  }
  redirect(`${await salesPipelinePath()}?${params}`);
}
