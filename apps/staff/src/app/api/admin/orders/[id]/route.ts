import {staffOrderDetail} from "../../../../../lib/order-operations";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return staffOrderDetail(request,(await params).id);}
