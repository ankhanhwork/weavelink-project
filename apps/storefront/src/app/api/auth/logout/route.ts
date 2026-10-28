import { logout } from "@weavelink/auth/server";

export const runtime = "nodejs";
export const POST = (request: Request) => logout(request, "Customer");
