import { searchLogs } from "../../../../lib/system-ops";
export const runtime="nodejs";
export async function GET(request:Request) {return searchLogs(request);}
