import { productModel } from "../../../../../lib/product-admin";
export const runtime="nodejs";
export async function GET(request:Request){return productModel(request);}
