import { deleteStaff } from "../../../../../../lib/staff-accounts";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {return deleteStaff(request,(await params).id);}
