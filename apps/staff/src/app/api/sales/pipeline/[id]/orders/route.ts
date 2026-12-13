import { salesLeadOrders } from "../../../../../../lib/sales-pipeline";
export const runtime = "nodejs";
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return salesLeadOrders(request, (await params).id);
}
