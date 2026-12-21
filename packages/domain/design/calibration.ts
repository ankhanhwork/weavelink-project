import type {Configuration,Photo,Rules,Trims} from "./model";

// S22 (P1 step 3, 2026-11-24): mockups use the calibrated garment photo of the chosen material, colour and side.
// A photo is calibrated when it carries the frame of the 300×400 mm print surface (product_variant_images.print_frame).
export const colors:Record<string,string>={White:"#ffffff",Navy:"#263442",Black:"#30302f"};
export const previewTrimColours=(trims?:Trims)=>({collar:colors[trims?.collar??""],cuffs:colors[trims?.cuffs??""]});
export type PhotoSet={front?:Photo;back?:Photo};
export function previewSupport(photos:Photo[]|undefined,c:Pick<Configuration,"color"|"material">):{reason:string;colour?:string;photos?:PhotoSet}{
  if(!photos?.length)return {reason:"This product has no calibrated mockup photos yet."};
  if(!colors[c.color])return {reason:"This colour has no prepared photographic recipe."};
  const pick=(side:"Front"|"Back")=>photos.find(p=>p.material===c.material&&p.color===c.color&&p.side===side);
  const set={front:pick("Front"),back:pick("Back")};
  if(!set.front&&!set.back)return {reason:"This material and colour has no mockup photo yet. The draft remains editable and saveable."};
  return {colour:colors[c.color],photos:set,reason:""};
}
// The photo frame is a 300×400 mm reference box; the product's own print area (largest per side, origin 0) is drawn at that scale.
export function surfaceFor(areas:Pick<Rules["areas"][number],"side"|"width_mm"|"height_mm">[]){
  const pick=(side:"Front"|"Back"|"LeftSleeve")=>areas.filter(a=>a.side===side).sort((a,b)=>b.width_mm*b.height_mm-a.width_mm*a.height_mm)[0];
  const one=(a?:{width_mm:number;height_mm:number})=>a?{w:Number(a.width_mm),h:Number(a.height_mm)}:undefined;
  return {front:one(pick("Front")),back:one(pick("Back")),sleeve:one(pick("LeftSleeve"))};
}
export function calibratedRules(r:Pick<Rules,"areas"|"photos">){
  return !!r.photos?.length&&r.areas.length>0&&r.areas.every(a=>Number(a.origin_x_mm)===0&&Number(a.origin_y_mm)===0);
}
