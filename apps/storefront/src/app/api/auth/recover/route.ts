import { requestPasswordReset } from "@weavelink/auth/recovery-server";
export const runtime = "nodejs";
export const POST = (request: Request) => requestPasswordReset(request, "Customer");
