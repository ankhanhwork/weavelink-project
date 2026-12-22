import {cookies} from "next/headers";
import {LANG_COOKIE,toLang} from "@weavelink/auth/language";
import {ProductEditor} from "../../product-editor";
export const metadata = { title: "WeaveLink | Staff - Design rules" };
export default async function DesignRules({params}:{params:Promise<{id:string}>}){return <ProductEditor lang={toLang((await cookies()).get(LANG_COOKIE)?.value)} id={(await params).id} rules/>;}
