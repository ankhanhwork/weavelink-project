import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {readSessionToken,safeReturnTo} from "@weavelink/auth/security";
import {NotificationPanel} from "@weavelink/auth/notification-panel";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const p=await searchParams,origin=typeof p.return_to==="string"?safeReturnTo(p.return_to,"Customer"):"/";
  const back=origin==="/notifications"?"/":origin;
  if(!readSessionToken((await cookies()).toString(),"Customer"))redirect(`/login?return_to=${encodeURIComponent(`/notifications?${new URLSearchParams({return_to:back})}`)}`);
  return <NotificationPanel portal="Customer" back={back}/>;
}
