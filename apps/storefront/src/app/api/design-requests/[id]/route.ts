import {readRequest} from "../../../../lib/design-requests";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return readRequest(request,(await params).id);}
