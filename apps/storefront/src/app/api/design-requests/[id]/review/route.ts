import {reviewSharedDesign} from "../../../../../lib/design-requests";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){return reviewSharedDesign(request,(await params).id);}
