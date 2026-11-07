import {designWorkspaceImage} from "../../../../../../../lib/design-workspace";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{design_id:string;asset_id:string}>}){const p=await params;return designWorkspaceImage(request,p.design_id,p.asset_id);}
