import { CustomerDirectory } from "../../customer-directory";
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  return <CustomerDirectory title="Customer" base="/admin/customers" query={typeof q === "string" ? q : ""} />;
}
