import {contractTemplate} from "../../../../../../lib/contract-templates";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return contractTemplate(request,(await params).id);}
