import {cookies} from "next/headers";
import {redirect,notFound} from "next/navigation";
import {readSessionToken} from "@weavelink/auth/security";
import {uuid} from "../../../../../../packages/domain/design/model";
import {CreateOrder} from "./form";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const p=await searchParams;if(typeof p.design_id!=="string"||!uuid.test(p.design_id))notFound();const revisionOrderId=typeof p.order_id==="string"&&uuid.test(p.order_id)?p.order_id:undefined;if(!readSessionToken((await cookies()).toString(),"Customer"))redirect(`/login?return_to=${encodeURIComponent(`/orders/new?design_id=${p.design_id}${revisionOrderId?`&order_id=${revisionOrderId}`:""}`)}`);const draftQuoteId=!revisionOrderId&&typeof p.quote_id==="string"&&uuid.test(p.quote_id)?p.quote_id:undefined;return <CreateOrder trackingEnabled={process.env.ANALYTICS_CHECKOUT_TRACKING_ENABLED==='true'} designId={p.design_id} orderId={revisionOrderId} quoteId={draftQuoteId}/>;}
