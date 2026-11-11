import { listStaff, inviteStaff } from "../../../../lib/staff-accounts";
export const runtime="nodejs";
export async function GET(request:Request) {return listStaff(request);}
export async function POST(request:Request) {return inviteStaff(request);}
