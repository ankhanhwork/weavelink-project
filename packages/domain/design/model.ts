import {printProblem,type Fabric,type Override,type PrintRule} from "../catalog/print-rules.ts";
import {region,regionProblem,type Region,type Shape} from "./shapes.ts";
import modelOutlines from "./model-outlines.json" with {type:"json"};
import workShirtPockets from "./work-shirt-pockets.json" with {type:"json"};
// MFG-05 physical coordinates are relative to the printable area's top-left.
export const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export type Side = "Front" | "Back";
// Sleeve prints and part colours (owner request 2026-12-21) are a polo pilot: Dony has still to confirm the sleeve print
// area and the trim colours it can make. They live in the design's configuration, not in design_placements.
export type SleeveSide = "LeftSleeve" | "RightSleeve";
export type PrintSide = Side | SleeveSide;
export const sleeveSides:SleeveSide[] = ["LeftSleeve","RightSleeve"];
export const isSleeve=(side:string):side is SleeveSide=>side==="LeftSleeve"||side==="RightSleeve";
// The outline is traced on the orthographic polo model, in millimetres from the editor surface's top-left.
export const poloSleeve = {width_mm:360,height_mm:290,top_mm:-50,legacy_dx_mm:135,legacy_dy_mm:50,
  outlines:{
    LeftSleeve:[[39,1],[308,1],[315,49],[312,71],[297,112],[289,151],[282,194],[278,243],[270,287],[84,287],[71,243],[61,194],[43,174],[23,141],[12,83],[22,43]],
    RightSleeve:[[50,1],[320,1],[329,48],[342,78],[351,111],[341,163],[329,193],[298,216],[279,248],[270,287],[84,287],[83,243],[82,192],[80,159],[67,139],[59,106],[48,79],[45,42]],
  },
};
export const pilotStyles:Record<string,{sleeve:{width_mm:number;height_mm:number};trims:("collar"|"cuffs")[]}> = {polo:{sleeve:poloSleeve,trims:["collar","cuffs"]}};
export type Trims = {collar?:string;cuffs?:string};
export type Placement = {asset_id:string;original_asset_id?:string;side:PrintSide;x_mm:number;y_mm:number;width_mm:number;height_mm:number;processing_method:"Original"|"SolidBackgroundRemoval"|"SubjectSegmentation"|"VectorLogo";rotation_deg?:number};
export type Area = {size:string;side:PrintSide;width_mm:number;height_mm:number;origin_x_mm:number;origin_y_mm:number};
export type Template = {id:string;side:Side;asset_id:string;surface:{width_mm:number;height_mm:number}};
export type Method = {id:string;name:string;compatible_materials:string[]|null;incompatible_materials:string[]|null;sides:Side[]}&Partial<Omit<PrintRule,"id"|"name">>;
// S22 (P1 step 3): a calibrated garment photo; frame is where the 300×400 mm print surface sits, as image fractions.
export type Photo = {material:string;color:string;side:"Front"|"Back";asset_id:string;frame:{origin:number[];u:number[];v:number[]}};
export type Rules = {product_id:string;product_version_id:string;version:number;name:string;style?:string|null;models?:{label:string;color:string;side?:string;asset_id:string;frame:{origin:number[];u:number[];v:number[]}}[];colors:string[];materials:string[];methods:Method[];sizes:string[];areas:Area[];templates:Template[];fabrics?:Fabric[];material_colors?:Record<string,string[]>;light_colors?:string[];overrides?:Override[];photos?:Photo[];shapes?:Shape[]};
export type Configuration = {color:string;material:string;print_method:string;placements:Placement[];artwork_colors?:number;artwork_gradient?:boolean;trims?:Trims};
/** The pilot sleeve areas of a style, one per order size, added to the product's own print areas. */
export function withPilotAreas<T extends Pick<Rules,"style"|"sizes"|"areas">>(r:T):T{
  const pilot=pilotStyles[r.style??""];if(!pilot)return r;
  const sizes=r.sizes.length?r.sizes:[...new Set(r.areas.map(a=>a.size))];
  return {...r,areas:[...r.areas,...sleeveSides.flatMap(side=>sizes.map(size=>({size,side,width_mm:pilot.sleeve.width_mm,height_mm:pilot.sleeve.height_mm,origin_x_mm:0,origin_y_mm:0})))]};
}
/** The colours a trim may take: the fabric colours offered for the chosen fabric (pilot rule, pending Dony). */
export const trimColours=(r:Pick<Rules,"colors"|"material_colors">,material:string)=>r.material_colors?.[material]?.length?r.material_colors[material]:r.colors;
export class DesignError extends Error {
  status:number;code:string;fields:Record<string,string>;
  constructor(status:number,code:string,message:string,fields:Record<string,string>={}){super(message);this.status=status;this.code=code;this.fields=fields;}
}
export function object(value:unknown,keys:string[]) : Record<string,unknown> {
  if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))throw new DesignError(422,"INVALID_INPUT","Unexpected or invalid fields.");
  return value as Record<string,unknown>;
}
export function configuration(value:unknown):Configuration {
  const c=object(value,["color","material","print_method","placements","artwork_colors","artwork_gradient","trims"]);
  let trims:Trims|undefined;
  if(c.trims!==undefined){const t=object(c.trims,["collar","cuffs"]);if(Object.values(t).some(v=>typeof v!=="string"||!v.length||v.length>50))throw new DesignError(422,"INVALID_CONFIGURATION","Choose a colour for each garment part.");trims=t as Trims;}
  if((c.artwork_colors!==undefined&&(!Number.isSafeInteger(c.artwork_colors)||Number(c.artwork_colors)<1||Number(c.artwork_colors)>99))||(c.artwork_gradient!==undefined&&typeof c.artwork_gradient!=="boolean"))throw new DesignError(422,"INVALID_CONFIGURATION","Enter the logo colour count (1–99) and whether it has gradients.");
  if([c.color,c.material,c.print_method].some(v=>typeof v!=="string"||!v.length||v.length>200)||!Array.isArray(c.placements)||c.placements.length>5)throw new DesignError(422,"INVALID_CONFIGURATION","Choose supported options and at most five artworks.");
  const placements=c.placements.map(value=>{
    const p=object(value,["asset_id","original_asset_id","side","x_mm","y_mm","width_mm","height_mm","processing_method","rotation_deg"]);
    if(p.rotation_deg!==undefined&&(!isSleeve(String(p.side))||typeof p.rotation_deg!=="number"||!Number.isFinite(p.rotation_deg)||p.rotation_deg<-180||p.rotation_deg>180))throw new DesignError(422,"INVALID_PLACEMENT","Rotation is available on sleeves only, from -180° to 180°.");
    if(typeof p.asset_id!=="string"||!uuid.test(p.asset_id)||!["Front","Back",...sleeveSides].includes(String(p.side))||!["Original","SolidBackgroundRemoval","SubjectSegmentation","VectorLogo"].includes(String(p.processing_method))||
      [p.x_mm,p.y_mm,p.width_mm,p.height_mm].some(v=>typeof v!=="number"||!Number.isFinite(v))||Number(p.x_mm)<0||Number(p.y_mm)<0||Number(p.width_mm)<=0||Number(p.height_mm)<=0)throw new DesignError(422,"INVALID_PLACEMENT","Use nonnegative X/Y and positive dimensions in millimetres.");
    if(p.processing_method==="Original"?p.original_asset_id!==undefined:typeof p.original_asset_id!=="string"||!uuid.test(p.original_asset_id)||p.original_asset_id===p.asset_id)throw new DesignError(422,"INVALID_ORIGINAL","Processed artwork must retain a distinct owned original asset.");
    return p as Placement;
  });
  if(new Set(placements.map(p=>p.asset_id)).size!==placements.length)throw new DesignError(422,"DUPLICATE_ASSET","Each artwork appears once in the upload list.");
  return {color:c.color as string,material:c.material as string,print_method:c.print_method as string,placements,...(c.artwork_colors!==undefined?{artwork_colors:c.artwork_colors as number}:{}),...(c.artwork_gradient!==undefined?{artwork_gradient:c.artwork_gradient as boolean}:{}),...(trims?{trims}:{})};
}
/** The box a placement covers once turned about its centre (rotation is sleeve-only). */
export function rotatedBox(p:Pick<Placement,"x_mm"|"y_mm"|"width_mm"|"height_mm"|"rotation_deg">){
  const t=(p.rotation_deg??0)*Math.PI/180,w=Math.abs(p.width_mm*Math.cos(t))+Math.abs(p.height_mm*Math.sin(t)),h=Math.abs(p.width_mm*Math.sin(t))+Math.abs(p.height_mm*Math.cos(t));
  return {x_mm:p.x_mm+p.width_mm/2-w/2,y_mm:p.y_mm+p.height_mm/2-h/2,width_mm:w,height_mm:h};
}
export function fits(p:Placement,a:Area){const b=rotatedBox(p),e=1e-6;return p.side===a.side&&p.width_mm>0&&p.height_mm>0&&b.x_mm>=-e&&b.y_mm>=-e&&b.x_mm+b.width_mm<=a.width_mm+e&&b.y_mm+b.height_mm<=a.height_mm+e;}
/** Moves artwork saved against another product version so it keeps its distance from the garment's centre line, which areas are centred on. */
export function recentre(placements:Placement[],from:Pick<Area,"side"|"width_mm">[],to:Pick<Area,"side"|"width_mm">[]){
  const width=(areas:typeof from,side:string)=>Math.max(0,...areas.filter(a=>a.side===side).map(a=>Number(a.width_mm)));
  return placements.map(p=>{const a=width(from,p.side),b=width(to,p.side);return a&&b&&a!==b?{...p,x_mm:Math.round((p.x_mm+(b-a)/2)*1000)/1000}:p;});
}
// Only refine the two stock WL-WORK-104 rectangles. Staff edits and replacement photos keep their S19 rules.
const stockPockets=[
  [[-186,102],[-40,102],[-40,284],[-186,284]],
  [[28,102],[186,102],[186,284],[28,284]],
];
export function rulesForPhoto(r:Rules,c:Pick<Configuration,"material"|"color">):Rules{
  if(r.style!=="ppe_top"||!r.shapes)return r;
  const front=r.photos?.find(p=>p.side==="Front"&&p.material===c.material&&p.color===c.color);
  const pockets=front&&(workShirtPockets as Record<string,number[][][]>)[front.asset_id];
  if(!pockets)return r;
  return {...r,shapes:r.shapes.map(s=>{
    if(s.side!=="Front"||s.mode!=="block"||s.label!=="Chest pocket")return s;
    const index=stockPockets.findIndex(rect=>s.points.length===rect.length&&rect.every(([x,y],i)=>s.points[i][0]===x&&s.points[i][1]===y));
    return index<0?s:{...s,points:pockets[index]};
  })};
}
export function printRegion(r:Pick<Rules,"style"|"shapes">,a:Pick<Area,"side"|"width_mm"|"height_mm">):Region{
  if(isSleeve(a.side))return {outline:r.style==="polo"?poloSleeve.outlines[a.side]:undefined,block:[]};
  const zones=region(r.shapes,r.style,a.side,Number(a.width_mm),Number(a.height_mm));
  if(zones.outline)return zones;
  const outline=(modelOutlines as Record<string,number[][]>)[`${r.style}/${a.side}`];
  return {...zones,outline:outline?.map(([x,y])=>[x+a.width_mm/2,y])};
}
export function checkPlacement(p:Placement,r:Pick<Rules,"style"|"shapes"|"areas">,sizes?:string[]){
  const areas=r.areas.filter(a=>a.side===p.side).sort((a,b)=>b.width_mm*b.height_mm-a.width_mm*a.height_mm);
  const results=areas.filter(a=>!sizes||sizes.includes(a.size)).map(a=>{
    const placement={...p,x_mm:p.x_mm+(a.width_mm-areas[0].width_mm)/2};
    return {size:a.size,problem:fits(placement,a)?regionProblem(placement,printRegion(r,a)):{outside:true as const}};
  });
  if(sizes?sizes.every(size=>results.some(x=>x.size===size&&!x.problem)):results.some(x=>!x.problem))return null;
  return results.find(x=>x.problem&&"blocked" in x.problem)?.problem??{outside:true as const};
}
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
  const pilot=pilotStyles[r.style??""];
  for(const [part,colour] of Object.entries(c.trims??{}))if(!pilot?.trims.includes(part as "collar")||!trimColours(r,c.material).includes(colour as string))throw new DesignError(422,"UNSUPPORTED_TRIM","Choose a part colour offered for this product.",{trims:part});
  const placementRules=rulesForPhoto(r,c);
  for(const p of c.placements){
    if(isSleeve(p.side)){
      if(!r.areas.some(a=>a.side===p.side))throw new DesignError(422,"UNSUPPORTED_SIDE","This product has no sleeve print area.");
    }else if(method.sides.length&&!method.sides.includes(p.side))throw new DesignError(422,"UNSUPPORTED_SIDE","The selected print method does not support this side.");
    const shape=checkPlacement(p,placementRules,sizes);
    if(shape&&"blocked" in shape)throw new DesignError(422,"NO_PRINT_ZONE",`Artwork cannot cover the ${shape.blocked.toLowerCase()}. Move or resize it off the red area.`,{placements:shape.blocked});
    if(shape)throw new DesignError(422,"OUTSIDE_PRINT_AREA","Artwork must fit on the garment for the selected side and size.",{placements:"Move or resize the artwork."});
  }
  // Checkout uses exactly the exclusions validated here, even if the catalog photo changes later.
  return {style:r.style,shapes:placementRules.shapes?.filter(s=>s.mode==="block")??[]};
}
// keepSize (owner request 2026-12-19): move only; the size changes only if it would not fit the area.
// Owner request 2026-12-19: "Centre chest" centres the artwork across the chest line and keeps its size, like Centre.
export function shortcut(p:Placement,a:Pick<Area,"width_mm"|"height_mm">,position:"Left chest"|"Right chest"|"Centre chest"|"Centre",keepSize=false):Placement {
  const centred=position==="Centre"||position==="Centre chest";
  const scale=Math.min(keepSize?1:70/p.width_mm,keepSize?1:90/p.height_mm,a.width_mm/p.width_mm,a.height_mm/p.height_mm);
  const width=centred?p.width_mm:p.width_mm*scale,height=centred?p.height_mm:p.height_mm*scale;
  return {...p,width_mm:width,height_mm:height,x_mm:Math.max(0,Math.min(a.width_mm-width,centred?(a.width_mm-width)/2:position==="Left chest"?a.width_mm*.75-width/2:a.width_mm*.25-width/2)),y_mm:Math.max(0,Math.min(a.height_mm-height,position==="Centre"?(a.height_mm-height)/2:a.height_mm*.2))};
}
