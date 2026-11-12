import {requestSigningChallenge} from "../../../../../lib/orders";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){return requestSigningChallenge(request,(await params).id);}
