import {printProblem,type Fabric,type Override,type PrintRule} from "../catalog/print-rules.ts";
import {region,regionProblem,type Shape} from "./shapes.ts";
// MFG-05 physical coordinates are relative to the printable area's top-left.
export const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export type Side = "Front" | "Back";
export type Placement = {asset_id:string;original_asset_id?:string;side:Side;x_mm:number;y_mm:number;width_mm:number;height_mm:number;processing_method:"Original"|"SolidBackgroundRemoval"|"SubjectSegmentation"};
export type Area = {size:string;side:Side;width_mm:number;height_mm:number;origin_x_mm:number;origin_y_mm:number};
export type Template = {id:string;side:Side;asset_id:string;surface:{width_mm:number;height_mm:number}};
export type Method = {id:string;name:string;compatible_materials:string[]|null;incompatible_materials:string[]|null;sides:Side[]}&Partial<Omit<PrintRule,"id"|"name">>;
// S22 (P1 step 3): a calibrated garment photo; frame is where the 300×400 mm print surface sits, as image fractions.
export type Photo = {material:string;color:string;side:"Front"|"Back";asset_id:string;frame:{origin:number[];u:number[];v:number[]}};
export type Rules = {product_id:string;product_version_id:string;version:number;name:string;style?:string|null;models?:{label:string;color:string;side?:string;asset_id:string;frame:{origin:number[];u:number[];v:number[]}}[];colors:string[];materials:string[];methods:Method[];sizes:string[];areas:Area[];templates:Template[];fabrics?:Fabric[];material_colors?:Record<string,string[]>;light_colors?:string[];overrides?:Override[];photos?:Photo[];shapes?:Shape[]};
export type Configuration = {color:string;material:string;print_method:string;placements:Placement[];artwork_colors?:number;artwork_gradient?:boolean};
export class DesignError extends Error {
  status:number;code:string;fields:Record<string,string>;
  constructor(status:number,code:string,message:string,fields:Record<string,string>={}){super(message);this.status=status;this.code=code;this.fields=fields;}
}
export function object(value:unknown,keys:string[]) : Record<string,unknown> {
  if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))throw new DesignError(422,"INVALID_INPUT","Unexpected or invalid fields.");
  return value as Record<string,unknown>;
}
export function configuration(value:unknown):Configuration {
  const c=object(value,["color","material","print_method","placements","artwork_colors","artwork_gradient"]);
  if((c.artwork_colors!==undefined&&(!Number.isSafeInteger(c.artwork_colors)||Number(c.artwork_colors)<1||Number(c.artwork_colors)>99))||(c.artwork_gradient!==undefined&&typeof c.artwork_gradient!=="boolean"))throw new DesignError(422,"INVALID_CONFIGURATION","Enter the logo colour count (1–99) and whether it has gradients.");
  if([c.color,c.material,c.print_method].some(v=>typeof v!=="string"||!v.length||v.length>200)||!Array.isArray(c.placements)||c.placements.length>5)throw new DesignError(422,"INVALID_CONFIGURATION","Choose supported options and at most five artworks.");
  const placements=c.placements.map(value=>{
    const p=object(value,["asset_id","original_asset_id","side","x_mm","y_mm","width_mm","height_mm","processing_method"]);
    if(typeof p.asset_id!=="string"||!uuid.test(p.asset_id)||!["Front","Back"].includes(String(p.side))||!["Original","SolidBackgroundRemoval","SubjectSegmentation"].includes(String(p.processing_method))||
      [p.x_mm,p.y_mm,p.width_mm,p.height_mm].some(v=>typeof v!=="number"||!Number.isFinite(v))||Number(p.x_mm)<0||Number(p.y_mm)<0||Number(p.width_mm)<=0||Number(p.height_mm)<=0)throw new DesignError(422,"INVALID_PLACEMENT","Use nonnegative X/Y and positive dimensions in millimetres.");
    if(p.processing_method==="Original"?p.original_asset_id!==undefined:typeof p.original_asset_id!=="string"||!uuid.test(p.original_asset_id)||p.original_asset_id===p.asset_id)throw new DesignError(422,"INVALID_ORIGINAL","Processed artwork must retain a distinct owned original asset.");
    return p as Placement;
  });
  if(new Set(placements.map(p=>p.asset_id)).size!==placements.length)throw new DesignError(422,"DUPLICATE_ASSET","Each artwork appears once in the upload list.");
  return {color:c.color as string,material:c.material as string,print_method:c.print_method as string,placements,...(c.artwork_colors!==undefined?{artwork_colors:c.artwork_colors as number}:{}),...(c.artwork_gradient!==undefined?{artwork_gradient:c.artwork_gradient as boolean}:{})};
}
export function fits(p:Placement,a:Area){return p.side===a.side&&p.x_mm>=0&&p.y_mm>=0&&p.width_mm>0&&p.height_mm>0&&p.x_mm+p.width_mm<=a.width_mm&&p.y_mm+p.height_mm<=a.height_mm;}
export function validateConfiguration(c:Configuration,r:Rules,sizes?:string[]) {
  for(const [field,values] of [["color",r.colors],["material",r.materials]] as const)if(!values.includes(c[field]))throw new DesignError(422,"INCOMPATIBLE_OPTIONS","Choose an option supported by the current product.",{[field]:"Unsupported option"});
  // MFG-04 5.6.3: colours are offered per fabric when the product version maps them.
  const offered=r.material_colors?.[c.material];
  if(offered?.length&&!offered.includes(c.color))throw new DesignError(422,"COLOUR_NOT_ON_FABRIC","This colour is not available on the selected fabric.",{color:"Choose a colour offered for this fabric"});
  const method=r.methods.find(m=>m.id===c.print_method);
  if(!method)throw new DesignError(422,"INCOMPATIBLE_PRINT_METHOD","Select a print method offered for this product.",{print_method:"Unsupported print method"});
  const problem=method.code?printProblem(method as Method&PrintRule,r.fabrics?.find(f=>f.label===c.material),r.light_colors?.includes(c.color),r.overrides,{colors:c.artwork_colors,gradient:c.artwork_gradient})
    :!method.compatible_materials?.includes(c.material)||method.incompatible_materials?.includes(c.material)?"Select a print method with confirmed compatibility for this material.":null;
  if(problem)throw new DesignError(422,"INCOMPATIBLE_PRINT_METHOD",problem,{print_method:problem});
  if(sizes&&(!sizes.length||new Set(sizes).size!==sizes.length||sizes.some(s=>!r.sizes.includes(s))))throw new DesignError(422,"UNSUPPORTED_SIZE","Select supported order sizes.");
  for(const p of c.placements){
    if(method.sides.length&&!method.sides.includes(p.side))throw new DesignError(422,"UNSUPPORTED_SIDE","The selected print method does not support this side.");
    const areas=r.areas.filter(a=>a.side===p.side);
    // A design has no size. S30 must validate every selected size separately.
    if(sizes ? sizes.some(s=>!areas.some(a=>a.size===s&&fits(p,a))) : !areas.some(a=>fits(p,a)))throw new DesignError(422,"OUTSIDE_PRINT_AREA","Artwork must fit inside the printable area for every selected order size.",{placements:"Adjust the artwork or choose compatible sizes."});
    const shape=regionProblem(p,region(r.shapes,r.style,p.side,Math.max(...areas.map(a=>Number(a.width_mm))),Math.max(...areas.map(a=>Number(a.height_mm)))));
    if(shape&&"blocked" in shape)throw new DesignError(422,"NO_PRINT_ZONE",`Artwork cannot cover the ${shape.blocked.toLowerCase()}. Move or resize it off the red area.`,{placements:shape.blocked});
    if(shape)throw new DesignError(422,"OUTSIDE_PRINT_SHAPE","Artwork must stay inside the printable shape (green outline). Move or resize it.",{placements:"Outside the printable shape"});
  }
}
// keepSize (owner request 2026-12-19): move only; the size changes only if it would not fit the area.
// Owner request 2026-12-19: "Centre chest" centres the artwork across the chest line and keeps its size, like Centre.
export function shortcut(p:Placement,a:Area,position:"Left chest"|"Right chest"|"Centre chest"|"Centre",keepSize=false):Placement {
  const centred=position==="Centre"||position==="Centre chest";
  const scale=Math.min(keepSize?1:70/p.width_mm,keepSize?1:90/p.height_mm,a.width_mm/p.width_mm,a.height_mm/p.height_mm);
  const width=centred?p.width_mm:p.width_mm*scale,height=centred?p.height_mm:p.height_mm*scale;
  return {...p,width_mm:width,height_mm:height,x_mm:Math.max(0,Math.min(a.width_mm-width,centred?(a.width_mm-width)/2:position==="Left chest"?a.width_mm*.75-width/2:a.width_mm*.25-width/2)),y_mm:Math.max(0,Math.min(a.height_mm-height,position==="Centre"?(a.height_mm-height)/2:a.height_mm*.2))};
}
