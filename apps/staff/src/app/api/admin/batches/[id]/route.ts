import {staffBatchAction} from "../../../../../lib/batches";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){return staffBatchAction(request,(await params).id);}
