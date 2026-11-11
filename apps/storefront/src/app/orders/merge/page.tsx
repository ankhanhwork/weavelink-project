import {cookies} from "next/headers";
import {redirect,notFound} from "next/navigation";
import {readSessionToken} from "@weavelink/auth/security";
import {uuid} from "../../../../../../packages/domain/design/model";
import {ProductionChoice} from "./choice";
export const dynamic="force-dynamic";
// S31 Merge Option: /orders/merge?design_id={id}; the server quote carries the authoritative eligibility.
export default async function Page({searchParams}:{searchParams:Promise<{design_id?:string;quote_id?:string}>}){const{design_id,quote_id}=await searchParams;if(!quote_id||!uuid.test(quote_id)||(design_id&&!uuid.test(design_id)))notFound();if(!readSessionToken((await cookies()).toString(),"Customer"))redirect(`/login?return_to=${encodeURIComponent(`/orders/merge?design_id=${design_id??""}&quote_id=${quote_id}`)}`);return <ProductionChoice quoteId={quote_id}/>;}
