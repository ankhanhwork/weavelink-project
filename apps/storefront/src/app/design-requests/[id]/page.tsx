import {cookies} from "next/headers";
import {redirect,notFound} from "next/navigation";
import {readSessionToken,safeReturnTo} from "@weavelink/auth/security";
import {uuid} from "../../../../../../packages/domain/design/model";
import {RequestDetail} from "./request-detail";
export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const {id}=await params;if(!uuid.test(id))notFound();
  const p=await searchParams,origin=safeReturnTo(p.return_to,"Customer");
  const back=origin==="/designs"||origin.startsWith("/designs?")?origin:"/designs?tab=requested";
  if(!readSessionToken((await cookies()).toString(),"Customer"))redirect(`/login?return_to=${encodeURIComponent(`/design-requests/${id}?${new URLSearchParams({return_to:back})}`)}`);
  return <RequestDetail id={id} back={back}/>;
}
