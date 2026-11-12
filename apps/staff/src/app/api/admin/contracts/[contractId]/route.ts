import {contractDetail} from "../../../../../lib/contract-templates";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{contractId:string}>}){return contractDetail(request,(await params).contractId);}
