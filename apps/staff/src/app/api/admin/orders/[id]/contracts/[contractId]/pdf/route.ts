import {staffContractDownload} from "../../../../../../../../../src/lib/order-operations";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string;contractId:string}>}){const p=await params;return staffContractDownload(request,p.id,p.contractId);}
