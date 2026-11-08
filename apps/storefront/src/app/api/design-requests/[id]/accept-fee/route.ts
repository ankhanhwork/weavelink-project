import {acceptDesignFee} from "../../../../../lib/design-requests";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){return acceptDesignFee(request,(await params).id);}
