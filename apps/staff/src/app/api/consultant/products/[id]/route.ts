import {cookies} from "next/headers";
import {LANG_COOKIE,toLang} from "@weavelink/auth/language";
import {salesProduct} from "../../../../../lib/product-admin";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return salesProduct(request,(await params).id,toLang((await cookies()).get(LANG_COOKIE)?.value));}
