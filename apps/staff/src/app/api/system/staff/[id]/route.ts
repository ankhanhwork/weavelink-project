import { staffDetail, updateStaff } from "../../../../../lib/staff-accounts";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {return staffDetail(request,(await params).id);}
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}) {return updateStaff(request,(await params).id);}
