import {cookies} from "next/headers";
import {notFound,redirect} from "next/navigation";
import {readSessionToken} from "@weavelink/auth/security";
import {uuid} from "../../../../../../packages/domain/design/model";
import {RequestForm} from "./request-form";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const p=await searchParams;if(typeof p.product_id!=="string"||!uuid.test(p.product_id))notFound();
  if(!readSessionToken((await cookies()).toString(),"Customer"))redirect(`/login?return_to=${encodeURIComponent(`/design-requests/new?product_id=${p.product_id}`)}`);
  return <RequestForm productId={p.product_id}/>;
}
