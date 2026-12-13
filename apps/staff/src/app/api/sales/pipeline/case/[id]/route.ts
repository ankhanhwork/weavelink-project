import {salesCaseDetail} from "../../../../../../lib/sales-pipeline";

export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
  return salesCaseDetail(request,(await params).id);
}
