import type {Configuration,Rules} from "./model";

// Authored geometry belongs only to this synthetic polo, never to another product.
export const poloCalibration={
  id:"polo-demo-v1",
  source_commit:"754e79637a5b972967268fd0e0919226a80d3e07",
  product_id:"35f37346-e794-57d5-b077-84d35fa8d11f",
  product_version_id:"aba479cf-262f-54d5-6b38-a8a6ee0ac7d3",
  // MFG-04 5.6 created version 2 (md5 id from migration 20261123090000) with the same templates; version 1 designs keep their preview.
  // P1 core-style migration (20261123180000) created version 3 (md5 'p1-colours:'||v2) with the same templates.
  product_version_ids:["e76dfcaf-a753-5422-85e4-b542208bb11f","aba479cf-262f-54d5-6b38-a8a6ee0ac7d3","bf4339d3-7665-39c1-63dd-9407fb7c4cf1"],
  width_mm:300,height_mm:400,
};
const colors:Record<string,string>={White:"#ffffff",Navy:"#263442",Black:"#30302f"};
export function previewSupport(product:string,version:string,c:Pick<Configuration,"color"|"material">){
  if(product!==poloCalibration.product_id||!poloCalibration.product_version_ids.includes(version))return {reason:"This product version has no calibrated photographic template."};
  if(!colors[c.color])return {reason:"This colour has no prepared photographic recipe."};
  if(c.material!=="100% cotton")return {reason:"This fabric has no verified photographic appearance. The draft remains editable and saveable."};
  return {colour:colors[c.color],reason:""};
}
export function calibratedRules(r:Rules){
  return r.product_id===poloCalibration.product_id&&poloCalibration.product_version_ids.includes(r.product_version_id)&&
    (["Front","Back"] as const).every(side=>r.templates.some(t=>t.side===side&&t.surface.width_mm===300&&t.surface.height_mm===400)&&
      r.areas.filter(a=>a.side===side).length>0&&r.areas.filter(a=>a.side===side).every(a=>a.width_mm===300&&a.height_mm===400&&a.origin_x_mm===0&&a.origin_y_mm===0));
}
