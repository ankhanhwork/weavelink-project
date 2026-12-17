import {staffBatches} from "../../../../lib/batches";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request){return staffBatches(request);}
