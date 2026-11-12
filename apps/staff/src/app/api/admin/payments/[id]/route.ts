import {paymentAction,paymentDetail} from "../../../../../lib/payments";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return paymentDetail(request,(await params).id);}
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){return paymentAction(request,(await params).id);}
