import {orderOptions} from "../../../../lib/orders";
export const runtime="nodejs";
export async function GET(request:Request){return orderOptions(request,new URL(request.url).searchParams.get("design_id")??"");}
