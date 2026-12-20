import {staffOrderImage} from "../../../../../../../lib/order-operations";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string;asset_id:string}>}){const {id,asset_id}=await params;return staffOrderImage(request,id,asset_id);}
