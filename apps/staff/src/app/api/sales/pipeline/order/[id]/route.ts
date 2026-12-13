import { salesPipelineFocus } from "../../../../../../lib/sales-pipeline";
export const runtime = "nodejs";
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return salesPipelineFocus(request, (await params).id);
}
