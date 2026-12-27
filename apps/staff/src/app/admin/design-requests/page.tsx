import { redirect } from "next/navigation";
import { salesPipelinePath } from "../../../lib/staff-page-access";

// Requests are handled on the case page (owner answer C-05, 2026-12-22); old notifications and links still open here.
export default async function Page({ searchParams }: { searchParams: Promise<{ request_id?: string }> }) {
  const { request_id } = await searchParams, pipeline = await salesPipelinePath();
  redirect(request_id && /^[0-9a-f-]{36}$/i.test(request_id) ? `${pipeline}/case/${request_id}` : pipeline);
}
