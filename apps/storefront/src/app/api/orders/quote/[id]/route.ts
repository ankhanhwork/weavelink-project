import {readOrderQuote} from "../../../../../lib/orders";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return readOrderQuote(request,(await params).id);}
