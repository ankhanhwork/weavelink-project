import { session } from "@weavelink/auth/server";

export const runtime = "nodejs";
// ?optional=1 is for pages open to visitors: being signed out is a normal answer there (204), not a console error.
export async function GET(request: Request) {
  const response = await session(request, "Customer");
  if (response.status === 401 && new URL(request.url).searchParams.get("optional") === "1") return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  return response;
}
