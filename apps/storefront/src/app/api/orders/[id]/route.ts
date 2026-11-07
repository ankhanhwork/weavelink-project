import {getOrderRoute} from "../../../../lib/orders";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return getOrderRoute(request,(await params).id);}
