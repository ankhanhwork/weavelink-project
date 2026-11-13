import { resetPassword } from "@weavelink/auth/recovery-server";
export const runtime = "nodejs";
export const POST = (request: Request) => resetPassword(request, "Customer");
