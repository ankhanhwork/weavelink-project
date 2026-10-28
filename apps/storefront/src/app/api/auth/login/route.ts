import { login } from "@weavelink/auth/server";

export const runtime = "nodejs";
export const POST = (request: Request) => login(request, "Customer");
