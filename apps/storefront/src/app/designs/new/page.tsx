import {cookies} from "next/headers";
import {redirect,notFound} from "next/navigation";
import {readSessionToken,safeReturnTo} from "@weavelink/auth/security";
import {uuid} from "../../../../../../packages/domain/design/model";
import {DesignWorkspace} from "./workspace";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const p=await searchParams;
  if(typeof p.product_id!=="string"||!uuid.test(p.product_id)||(p.design_id!==undefined&&(typeof p.design_id!=="string"||!uuid.test(p.design_id))))notFound();
  if(p.mode!==undefined&&(typeof p.mode!=="string"||!["mockups","try-on","design"].includes(p.mode)))notFound();
  const back=safeReturnTo(p.return_to,"Customer");
  const query=new URLSearchParams({product_id:p.product_id,return_to:back});
  if(typeof p.mode==="string")query.set("mode",p.mode);
  if(typeof p.design_id==="string")query.set("design_id",p.design_id);
  if(!readSessionToken((await cookies()).toString(),"Customer"))redirect(`/login?return_to=${encodeURIComponent(`/designs/new?${query}`)}`);
  return <DesignWorkspace productId={p.product_id} designId={typeof p.design_id==="string"?p.design_id:undefined} back={back} initialMode={p.mode==="mockups"||p.mode==="try-on"?p.mode:"design"}/>;
}
