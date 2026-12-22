import {salesProduct} from "../../../../../lib/product-admin";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return salesProduct(request,(await params).id);}
