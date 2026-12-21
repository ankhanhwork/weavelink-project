import {readOrderImage} from "../../../../../../lib/orders";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string;asset_id:string}>}){const {id,asset_id}=await params;return readOrderImage(request,id,asset_id);}
