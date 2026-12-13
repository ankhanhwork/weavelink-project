import { redirect } from "next/navigation";
import { salesPipelinePath } from "../../../../lib/staff-page-access";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const query = new URLSearchParams({ order: (await params).id });
  redirect(`${await salesPipelinePath()}?${query}`);
}
