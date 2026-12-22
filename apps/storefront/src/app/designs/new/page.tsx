import {cookies} from "next/headers";
import {redirect,notFound} from "next/navigation";
import {readSessionToken,safeReturnTo} from "@weavelink/auth/security";
import {uuid} from "../../../../../../packages/domain/design/model";
import {DesignWorkspace} from "./workspace";
import {readStyleMaterials} from "../../../lib/catalog-query";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const p=await searchParams;
  if(typeof p.product_id!=="string"||!uuid.test(p.product_id)||(p.design_id!==undefined&&(typeof p.design_id!=="string"||!uuid.test(p.design_id))))notFound();
  if(p.mode!==undefined&&(typeof p.mode!=="string"||!["mockups","try-on","design"].includes(p.mode)))notFound();
  if(p.dialog!==undefined||p.asset_id!==undefined){
    if(p.dialog!=="remove-background"||typeof p.asset_id!=="string"||!uuid.test(p.asset_id)||!p.design_id||(p.mode!==undefined&&p.mode!=="design"))notFound();
  }
  const back=safeReturnTo(p.return_to,"Customer");
  const query=new URLSearchParams({product_id:p.product_id,return_to:back});
  if(typeof p.mode==="string")query.set("mode",p.mode);
  if(typeof p.design_id==="string")query.set("design_id",p.design_id);
  // The fabric and colour picked on the product page; the workspace ignores values this product does not offer.
  const pick=(value:unknown)=>typeof value==="string"&&value.length<=120?value:undefined,material=pick(p.material),color=pick(p.color);
  if(material)query.set("material",material);
  if(color)query.set("color",color);
  if(typeof p.asset_id==="string"){
    query.set("dialog","remove-background");
    query.set("asset_id",p.asset_id);
  }
  if(!readSessionToken((await cookies()).toString(),"Customer"))redirect(`/login?return_to=${encodeURIComponent(`/designs/new?${query}`)}`);
  const materialVariants=p.design_id===undefined?await readStyleMaterials(p.product_id):[];
  return <DesignWorkspace initialMaterial={material} initialColour={color} materialVariants={materialVariants} tryOnEnabled={process.env.MFG05_TRYON_ENABLED==='true'} trackingEnabled={process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED==='true'} productId={p.product_id} designId={typeof p.design_id==="string"?p.design_id:undefined} back={back} initialMode={p.mode==="mockups"||p.mode==="try-on"?p.mode:"design"} fromOrder={p.from==="order"} autoCheck={p.check==="1"} linkedArtwork={typeof p.asset_id==="string"?p.asset_id:undefined}/>;
}
