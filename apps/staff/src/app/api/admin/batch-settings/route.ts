import {staffBatchSettings,staffBatchSettingsSave} from "../../../../lib/batches";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request){return staffBatchSettings(request);}
export async function POST(request:Request){return staffBatchSettingsSave(request);}
