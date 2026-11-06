import { productResponse } from "../../../../lib/catalog-http";
export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: {params: Promise<{id:string}>}) {
  return productResponse((await context.params).id);
}
