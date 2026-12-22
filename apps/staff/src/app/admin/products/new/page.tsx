import {cookies} from "next/headers";
import {LANG_COOKIE,toLang} from "@weavelink/auth/language";
import {ProductEditor} from "../product-editor";
export const metadata = { title: "WeaveLink | Staff - New product" };
export default async function NewProduct(){return <ProductEditor lang={toLang((await cookies()).get(LANG_COOKIE)?.value)}/>;}
