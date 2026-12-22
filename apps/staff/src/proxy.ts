import {readSessionToken} from "@weavelink/auth/security";

// Signed-out visitors go to sign-in instead of an empty Staff shell. This only checks that a session cookie is present;
// every page and API still checks the session and the role.
export function proxy(request:Request) {
  if(readSessionToken(request.headers.get("cookie"),"Staff"))return;
  const {pathname,search}=new URL(request.url),login=new URL("/staff/login",request.url);
  login.searchParams.set("return_to",pathname+search);
  return Response.redirect(login,307);
}
export const config={matcher:["/admin/:path*","/consultant/:path*"]};
