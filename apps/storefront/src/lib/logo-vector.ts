import ImageTracer from "imagetracerjs";
import {flatten,logoSvg,mainColours,type Rgb} from "../../../../packages/domain/design/vector.ts";
type Segment={type:"L"|"Q";x1:number;y1:number;x2:number;y2:number;x3?:number;y3?:number};
type Path={segments:Segment[];holechildren:number[];isholepath:boolean};
const n=(v:number)=>String(Math.round(v*10)/10);
const outline=(s:Segment[])=>`M ${n(s[0].x1)} ${n(s[0].y1)} ${s.map(p=>p.type==="Q"?`Q ${n(p.x2)} ${n(p.y2)} ${n(p.x3!)} ${n(p.y3!)}`:`L ${n(p.x2)} ${n(p.y2)}`).join(" ")} Z`;
/** Traces flat artwork into an SVG with at most `count` colours. Transparent pixels stay empty.
 * `brand` lists the colours of the original: an AI redraw shifts them a little, so close matches return to the original colour. */
export function traceLogo(image:{data:Uint8ClampedArray;width:number;height:number},count:number,brand:Rgb[]=[]) {
  const {width,height}=image,{colours}=mainColours(image.data,width,count);
  if(!colours.length)throw new Error("This artwork is empty.");
  const pal=[...colours.map(([r,g,b])=>({r,g,b,a:255})),{r:0,g:0,b:0,a:0}];
  const traced=ImageTracer.imagedataToTracedata({data:flatten(image.data,width,height,colours),width,height},{pal,colorquantcycles:1,pathomit:8,ltres:1,qtres:1,rightangleenhance:true}) as {layers:Path[][]};
  const gap=(a:Rgb,b:Rgb)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),own=(c:Rgb)=>brand.filter(b=>gap(b,c)<70).sort((a,b)=>gap(a,c)-gap(b,c))[0]??c;
  const paths:{colour:Rgb;d:string}[]=[];
  colours.forEach((colour,k)=>{
    const layer=traced.layers[k]??[],d=layer.filter(p=>!p.isholepath&&p.segments.length).map(p=>[p,...p.holechildren.map(i=>layer[i])].filter(x=>x?.segments.length).map(x=>outline(x.segments)).join(" ")).join(" ");
    if(d)paths.push({colour:own(colour),d});
  });
  if(!paths.length)throw new Error("No clear shapes were found. Use a larger or simpler image.");
  return logoSvg(width,height,paths);
}
