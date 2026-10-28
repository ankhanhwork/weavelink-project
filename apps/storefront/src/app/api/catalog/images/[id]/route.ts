import { imageResponse } from "../../../../../lib/catalog-http";
export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: {params: Promise<{id:string}>}) {
  return imageResponse((await context.params).id);
}
