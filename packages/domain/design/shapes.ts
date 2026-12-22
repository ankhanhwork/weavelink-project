import {noPrintZones} from "./no-print.ts";
// Shape points are millimetres from the surface's top centre. Historical allow rows are retained for old snapshots
// and stay unused; only an allow row with this label is enforced, so designs saved on earlier versions keep their own limits.
export const PRINT_BOUNDARY = "Print boundary";
export type Shape = {side:"Front"|"Back";mode:"allow"|"block";label:string;points:number[][]};
export type Region = {outline?:number[][];block:{label:string;points:number[][]}[]};
export const inside=(p:number[],pts:number[][])=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [xi,yi]=pts[i],[xj,yj]=pts[j];if((yi>p[1])!==(yj>p[1])&&p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi)c=!c;}return c;};
export function region(shapes:Shape[]|undefined,style:string|null|undefined,side:"Front"|"Back",areaWidth:number,areaHeight:number):Region{
  const own=(shapes??[]).filter(s=>s.side===side&&s.mode==="block"),toArea=(points:number[][])=>points.map(p=>[p[0]+areaWidth/2,p[1]]);
  const boundary=(shapes??[]).find(s=>s.side===side&&s.mode==="allow"&&s.label===PRINT_BOUNDARY),outline=boundary&&toArea(boundary.points);
  if(!own.length)return {outline,block:noPrintZones(style,side,areaWidth,areaHeight).map(z=>({label:z.label,points:[[z.x_mm,z.y_mm],[z.x_mm+z.width_mm,z.y_mm],[z.x_mm+z.width_mm,z.y_mm+z.height_mm],[z.x_mm,z.y_mm+z.height_mm]]}))};
  return {outline,block:own.map(s=>({label:s.label||"No-print area",points:toArea(s.points)}))};
}
const cross=(a:number[],b:number[],c:number[])=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const within=(a:number,b:number,x:number)=>x>=Math.min(a,b)-1e-7&&x<=Math.max(a,b)+1e-7;
const onSegment=(a:number[],b:number[],p:number[])=>Math.abs(cross(a,b,p))<1e-7&&within(a[0],b[0],p[0])&&within(a[1],b[1],p[1]);
function edgesMeet(a:number[][],b:number[][],touch:boolean){
  return a.some((p,i)=>{
    const q=a[(i+1)%a.length];
    return b.some((r,j)=>{
      const s=b[(j+1)%b.length];
      if(touch&&(onSegment(p,q,r)||onSegment(p,q,s)||onSegment(r,s,p)||onSegment(r,s,q)))return true;
      return cross(p,q,r)*cross(p,q,s)<-1e-14&&cross(r,s,p)*cross(r,s,q)<-1e-14;
    });
  });
}
export function placementCorners(p:{x_mm:number;y_mm:number;width_mm:number;height_mm:number;rotation_deg?:number}){
  const w=p.width_mm/2,h=p.height_mm/2,cx=p.x_mm+w,cy=p.y_mm+h,angle=(p.rotation_deg??0)*Math.PI/180;
  const c=Math.cos(angle),s=Math.sin(angle);
  return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,y])=>[cx+x*c-y*s,cy+x*s+y*c]);
}
export function regionProblem(p:Parameters<typeof placementCorners>[0],r:Region):{blocked:string}|{outside:true}|null{
  const corners=placementCorners(p);
  const outline=r.outline;
  if(outline&&(corners.some(q=>!inside(q,outline))||edgesMeet(corners,outline,false)))return {outside:true};
  const zone=r.block.find(b=>edgesMeet(corners,b.points,true)||corners.some(q=>inside(q,b.points))||b.points.some(q=>inside(q,corners)));
  return zone?{blocked:zone.label}:null;
}
