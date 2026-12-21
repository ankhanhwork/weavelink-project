import {acceptQuoteRequest} from "../../../../../lib/orders";
export const runtime="nodejs";
export async function POST(request:Request,context:{params:Promise<{id:string}>}){return acceptQuoteRequest(request,(await context.params).id);}
