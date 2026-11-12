import { invitation } from "../../../../lib/staff-accounts";
export const runtime="nodejs";
export async function POST(request:Request) {return invitation(request);}
