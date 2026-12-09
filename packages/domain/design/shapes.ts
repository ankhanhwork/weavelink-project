import {noPrintZones} from "./no-print.ts";
// Owner decision 2026-12-07 (S19): Sales Admin draws, per product, where customers may print ('allow') and may not
// ('block'). Points are millimetres from the print area's top centre (x right, y down), so one drawing serves every size.
// Printable = inside the rectangular print area, inside an 'allow' shape (anywhere when there is none), outside every 'block'.
export type Shape = {side:"Front"|"Back";mode:"allow"|"block";label:string;points:number[][]};
export type Region = {allow:number[][][];block:{label:string;points:number[][]}[]};
export const inside=(p:number[],pts:number[][])=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [xi,yi]=pts[i],[xj,yj]=pts[j];if((yi>p[1])!==(yj>p[1])&&p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi)c=!c;}return c;};
// The rules of one side in print-area coordinates (top-left origin, like placements). A side the Sales Admin has not
// drawn keeps the style's built-in no-print zones.
export function region(shapes:Shape[]|undefined,style:string|null|undefined,side:"Front"|"Back",areaWidth:number,areaHeight:number):Region{
  const own=(shapes??[]).filter(s=>s.side===side);
  if(!own.length)return {allow:[],block:noPrintZones(style,side,areaWidth,areaHeight).map(z=>({label:z.label,points:[[z.x_mm,z.y_mm],[z.x_mm+z.width_mm,z.y_mm],[z.x_mm+z.width_mm,z.y_mm+z.height_mm],[z.x_mm,z.y_mm+z.height_mm]]}))};
  const move=(s:Shape)=>s.points.map(p=>[p[0]+areaWidth/2,p[1]]);
  return {allow:own.filter(s=>s.mode==="allow").map(move),block:own.filter(s=>s.mode==="block").map(s=>({label:s.label||"No-print area",points:move(s)}))};
}
// shortcut: the artwork rectangle is checked on a grid of points at most 5 mm apart, 0.5 mm inside its edges, so a
// sliver thinner than that can be missed; use exact polygon clipping if print tolerances get tighter than 5 mm.
export function regionProblem(p:{x_mm:number;y_mm:number;width_mm:number;height_mm:number},r:Region):{blocked:string}|{outside:true}|null{
  const steps=(from:number,length:number)=>{const n=Math.max(1,Math.ceil(length/5)),inner=Math.max(0,length-1);return Array.from({length:n+1},(_,i)=>from+(length-inner)/2+inner*i/n);};
  let outside=false;
  for(const x of steps(p.x_mm,p.width_mm))for(const y of steps(p.y_mm,p.height_mm)){
    const zone=r.block.find(b=>inside([x,y],b.points));
    if(zone)return {blocked:zone.label};
    if(r.allow.length&&!r.allow.some(a=>inside([x,y],a)))outside=true;
  }
  return outside?{outside:true}:null;
}
