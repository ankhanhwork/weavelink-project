import {cookies} from "next/headers";
import {notFound,redirect} from "next/navigation";
import {readSessionToken} from "@weavelink/auth/security";
import {uuid} from "../../../../../../packages/domain/design/model";
import {DesignReview} from "./review";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){
  const {id}=await params;if(!uuid.test(id))notFound();
  if(!readSessionToken((await cookies()).toString(),"Customer"))redirect(`/login?return_to=${encodeURIComponent(`/designs/${id}`)}`);
  return <DesignReview id={id}/>;
}
