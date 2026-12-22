import {productImage} from "../../../../../../lib/product-images";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return productImage(request,(await params).id,true);}
