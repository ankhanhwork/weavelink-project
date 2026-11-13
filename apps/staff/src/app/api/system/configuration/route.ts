import { readConfiguration, saveConfiguration } from "../../../../lib/system-ops";
export const runtime="nodejs";
export async function GET(request:Request) {return readConfiguration(request);}
export async function PUT(request:Request) {return saveConfiguration(request);}
