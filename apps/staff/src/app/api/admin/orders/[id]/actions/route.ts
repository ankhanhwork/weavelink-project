import {staffOrderAction} from "../../../../../../lib/order-operations";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){return staffOrderAction(request,(await params).id);}
