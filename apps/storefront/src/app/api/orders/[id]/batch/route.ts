import {orderBatchAction,readOrderBatch} from "../../../../../lib/orders";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return readOrderBatch(request,(await params).id);}
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){return orderBatchAction(request,(await params).id);}
