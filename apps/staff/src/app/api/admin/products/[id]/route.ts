import { productModel, mutateProduct } from "../../../../../lib/product-admin";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {return productModel(request,(await params).id);}
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {return mutateProduct(request,(await params).id);}
