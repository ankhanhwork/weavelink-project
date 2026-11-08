import {readSharedDesignImage} from "../../../../../../../../lib/design-requests";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string;version_id:string;asset_id:string}>}){const p=await params;return readSharedDesignImage(request,p.id,p.version_id,p.asset_id);}
