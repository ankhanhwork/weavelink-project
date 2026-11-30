import {cookies} from "next/headers";
import {notFound,redirect} from "next/navigation";
import {readSessionToken} from "@weavelink/auth/security";
import {uuid} from "../../../../../../packages/domain/design/model";
import {RequestForm} from "./request-form";
import {readProduct} from "../../../lib/catalog-query";
import {displayName} from "../../../lib/catalog-styles";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const p=await searchParams;if(typeof p.product_id!=="string"||!uuid.test(p.product_id))notFound();
  if(!readSessionToken((await cookies()).toString(),"Customer"))redirect(`/login?return_to=${encodeURIComponent(`/design-requests/new?product_id=${p.product_id}`)}`);
  // Card shown in step 1 (S24 mockup); the form still loads the Published rules itself before submitting.
  const product=await readProduct(p.product_id).catch(()=>null);
  const image=product?(product.catalog_image_url??(product.safe_image_ids?.[0]?`/api/catalog/images/${product.safe_image_ids[0]}`:null)):null;
  return <RequestForm productId={p.product_id} card={product?{name:displayName(product.name),detail:product.subcategory??product.category??"",image}:null}/>;
}
