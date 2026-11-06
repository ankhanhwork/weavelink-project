import { session } from "@weavelink/auth/server";

export const runtime = "nodejs";
export const GET = (request: Request) => session(request, "Customer");
