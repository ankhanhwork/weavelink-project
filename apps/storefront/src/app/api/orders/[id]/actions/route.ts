import {actOnOrder} from "../../../../../lib/orders";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){return actOnOrder(request,(await params).id);}
