import { resendInvitation } from "../../../../../../lib/staff-accounts";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {return resendInvitation(request,(await params).id);}
