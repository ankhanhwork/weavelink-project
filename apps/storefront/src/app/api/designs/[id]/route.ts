import {readDesign} from "../../../../lib/design-server";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return readDesign(request,(await params).id);}
