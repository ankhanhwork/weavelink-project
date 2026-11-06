import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {readSessionToken,safeReturnTo} from "@weavelink/auth/security";
import {NotificationPanel} from "@weavelink/auth/notification-panel";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const p=await searchParams,origin=typeof p.return_to==="string"?safeReturnTo(p.return_to,"Staff"):"/";
  const back=origin==="/notifications"||origin==="/admin/orders"?"/":origin;
  if(!readSessionToken((await cookies()).toString(),"Staff"))redirect(`/staff/login?return_to=${encodeURIComponent(`/notifications?${new URLSearchParams({return_to:back})}`)}`);
  return <NotificationPanel portal="Staff" back={back}/>;
}
