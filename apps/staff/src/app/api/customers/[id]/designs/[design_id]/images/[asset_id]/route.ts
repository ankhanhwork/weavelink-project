import { customerDesignImage } from "../../../../../../../../lib/customer-profile";
export const runtime = "nodejs";
export async function GET(request: Request, { params }: { params: Promise<{ id: string; design_id: string; asset_id: string }> }) {
  const p = await params;
  return customerDesignImage(request, p.id, p.design_id, p.asset_id);
}
