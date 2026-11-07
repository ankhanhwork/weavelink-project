import {cookies} from "next/headers";
import {redirect,notFound} from "next/navigation";
import {readSessionToken} from "@weavelink/auth/security";
import {uuid} from "../../../../../../packages/domain/design/model";
import {QuoteSummary} from "./summary";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{quote_id?:string}>}){const{quote_id}=await searchParams;if(!quote_id||!uuid.test(quote_id))notFound();if(!readSessionToken((await cookies()).toString(),"Customer"))redirect(`/login?return_to=${encodeURIComponent(`/orders/summary?quote_id=${quote_id}`)}`);return <QuoteSummary quoteId={quote_id}/>;}
