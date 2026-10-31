import {cancelRequest} from "../../../../../lib/design-requests";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){return cancelRequest(request,(await params).id);}
