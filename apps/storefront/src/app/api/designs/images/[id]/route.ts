import {designImage} from "../../../../../lib/design-images";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return designImage(request,(await params).id);}
