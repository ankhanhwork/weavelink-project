import type {Configuration,Photo,Rules} from "./model";

// S22 (P1 step 3, 2026-11-24): mockups use the calibrated garment photo of the chosen material, colour and side.
// A photo is calibrated when it carries the frame of the 300×400 mm print surface (product_variant_images.print_frame).
export const surface={width_mm:300,height_mm:400};
const colors:Record<string,string>={White:"#ffffff",Navy:"#263442",Black:"#30302f"};
export type PhotoSet={front?:Photo;back?:Photo};
export function previewSupport(photos:Photo[]|undefined,c:Pick<Configuration,"color"|"material">):{reason:string;colour?:string;photos?:PhotoSet}{
  if(!photos?.length)return {reason:"This product has no calibrated mockup photos yet."};
  if(!colors[c.color])return {reason:"This colour has no prepared photographic recipe."};
  const pick=(side:"Front"|"Back")=>photos.find(p=>p.material===c.material&&p.color===c.color&&p.side===side);
  const set={front:pick("Front"),back:pick("Back")};
  if(!set.front&&!set.back)return {reason:"This material and colour has no mockup photo yet. The draft remains editable and saveable."};
  return {colour:colors[c.color],photos:set,reason:""};
}
// The photo frame maps a 300×400 mm surface, so every side's template and print area must be exactly that surface.
export function calibratedRules(r:Pick<Rules,"templates"|"areas"|"photos">){
  return !!r.photos?.length&&(["Front","Back"] as const).every(side=>r.templates.some(t=>t.side===side&&t.surface.width_mm===surface.width_mm&&t.surface.height_mm===surface.height_mm)&&
    r.areas.filter(a=>a.side===side).length>0&&r.areas.filter(a=>a.side===side).every(a=>a.width_mm===surface.width_mm&&a.height_mm===surface.height_mm&&a.origin_x_mm===0&&a.origin_y_mm===0));
}
