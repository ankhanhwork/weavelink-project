import {downloadContract} from "../../../../../../../../src/lib/orders";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string;contractId:string}>}){const p=await params;return downloadContract(request,p.id,p.contractId);}
