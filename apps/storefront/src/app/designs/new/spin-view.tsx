"use client";
import {Icon} from "@weavelink/auth/icon";
import {useEffect,useRef,useState} from "react";
import type {PointerEvent} from "react";
import {spinLogoStrips,sectionStrips} from "../../../../../../packages/domain/design/spin.js";
import {fitted} from "../../../lib/design-preview/render.js";
import {Spinner} from "./spinner";
import {Info} from "./info";
import {garmentFeel,garmentShade,inkLight,loadFabricTiles} from "../../../../../../packages/domain/design/print-surface.js";
import {collarQuads,sleevePrintPoint,sleeveQuads,sleeveTube,torsoDepth} from "../../../../../../packages/domain/design/rig.js";
import {ModelView,loadModelSpec,type ModelSpec} from "./model-view";
import type {FlatAlignment} from "../../../lib/design-preview/flat-alignment";
import {poloSleeve} from "../../../../../../packages/domain/design/model";

// 360° turntable mockup (owner request 2026-11-25): 72 frames, 5° apart, cut from a turntable video.
// The artwork is drawn on a cylinder fitted to the shirt in each frame; it turns away and hides with the garment.
type Asset={image:ImageBitmap;x:number;y:number;w:number;h:number;side:string;rot?:number};
type Surface={front?:{w:number;h:number};back?:{w:number;h:number};sleeve?:{w:number;h:number}};
type FrameInfo={top:number;bot:number;cx:number;torso:number;angle?:number};
export {spinFor} from "../../../lib/spin-sets";
type Section={camera_distance:number;axis:number;angles:number;radii:Uint16Array};
type Rig={collar_masks?:boolean;sleeve:{shoulder:number[];cuff:number[];r0:number;r1:number;print_top_mm?:number;cuff_mm?:number};collar:{cz:number;gap?:number;bottom:{ax:number;az:number;y_back:number;y_front:number};top:{ax:number;az:number;y_back:number;y_front:number}}};
const caches=new Map<string,Promise<{frames:FrameInfo[];size:number;chest_mm?:number;box?:number;print_top_mm?:number;images:HTMLImageElement[];mattes:HTMLImageElement[];section:Section|null;rig:Rig|null;collars:HTMLImageElement[]|null}>>();
// A style folder may hold rig.json: sleeves and collar fitted to the photos (packages/domain/design/rig.js).
const rigs=new Map<string,Promise<Rig|null>>();
function loadRig(colour:string){const folder=colour.split("/")[0];let p=rigs.get(folder);if(!p){p=fetch(`/design-templates/${folder}/rig.json`).then(r=>r.ok?r.json():null).catch(()=>null);rigs.set(folder,p);}return p;}
// A style folder may hold section.json: the body's carved cross-section per photo row (prototypes/mockup-3d/builder/hybrid.py).
const sections=new Map<string,Promise<Section|null>>();
function loadSection(colour:string){const folder=colour.split("/")[0];let p=sections.get(folder);
  if(!p){p=fetch(`/design-templates/${folder}/section.json`).then(r=>r.ok?r.json():null).then((j:{camera_distance:number;axis:number;angles:number;rows:string}|null)=>j&&{camera_distance:j.camera_distance,axis:j.axis,angles:j.angles,radii:new Uint16Array(Uint8Array.from(atob(j.rows),c=>c.charCodeAt(0)).buffer)}).catch(()=>null);sections.set(folder,p);}
  return p;}
const picture=(src:string)=>new Promise<HTMLImageElement>((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>fail(new Error("Spin photos failed to load."));i.src=src;});
export function loadSpin(colour:string){
  const base=`/design-templates/${colour}`;let cache=caches.get(colour);
  if(!cache){cache=loadFabricTiles().catch(()=>undefined).then(()=>fetch(`${base}/frames.json`)).then(r=>r.json()).then((meta:{size:number;frames:FrameInfo[];direction?:number;chest_mm?:number;box?:number;print_top_mm?:number})=>{const order=meta.frames.map((_,k)=>meta.direction===-1?(meta.frames.length-k)%meta.frames.length:k);return {...meta,frames:order.map(k=>meta.frames[k]),order};}).then(async(meta)=>({...meta,images:await Promise.all(meta.order.map(k=>picture(`${base}/${String(k).padStart(2,"0")}.webp`))),mattes:await Promise.all(meta.order.map(k=>picture(`${base}/m${String(k).padStart(2,"0")}.png`))),section:meta.order.every((k,i)=>k===i)?await loadSection(colour):null,...await loadRig(colour).then(async rig=>({rig,
    // A rig may ship one collar mask per photo (collar/c00.png…, prototypes/mockup-3d/builder/collar_masks.py), shared by every colour of the set.
    collars:rig?.collar_masks?await Promise.all(meta.order.map(k=>picture(`/design-templates/${colour.split("/")[0]}/collar/c${String(k).padStart(2,"0")}.png`))).catch(()=>null):null}))}))
    .catch(e=>{caches.delete(colour);throw e;});caches.set(colour,cache);}
  return cache;
}
// The garment's outline in a frame, from the matte cut offline for every frame (m00.png…): a colour difference to the
// backdrop leaked fabric and prints onto the background and missed white cloth in shadow (owner check 2026-11-28).
const masks=new Map<string,HTMLCanvasElement>();
function shirtMask(matte:HTMLImageElement,s:number,key:string){
  const hit=masks.get(key);if(hit)return hit;
  const m=document.createElement("canvas");m.width=m.height=s;const x=m.getContext("2d",{willReadFrequently:true})!;x.drawImage(matte,0,0,s,s);
  const d=x.getImageData(0,0,s,s),p=d.data;
  for(let q=0;q<p.length;q+=4)p[q+3]=p[q];
  x.putImageData(d,0,0);masks.set(key,m);return m;
}
// The chosen fabric laid over the shirt in a frame (owner request 2026-11-25), cached per frame and fabric.
// The texture is laid in screen space at the shirt's millimetre scale; fine grain reads the same at every angle.
const fabricFrames=new Map<string,HTMLCanvasElement>();
// The weave depends only on the fabric and the photo scale, not on the angle: each pixel's value is worked out once
// and shared by all 72 frames (it was recomputed per frame, about a second of blocked page each).
const feels=new Map<string,Float32Array>();
function feelField(material:string,s:number,mmPerPx:number){const id=material+"|"+s+"|"+mmPerPx;let f=feels.get(id);if(!f){f=new Float32Array(s*s).fill(NaN);feels.set(id,f);}return f;}
// Brightness of a frame, used to give prints the shirt's light and folds (cached per frame).
const lights=new Map<string,Float32Array>();
function frameLight(img:HTMLImageElement,s:number,key:string){
  const hit=lights.get(key);if(hit)return hit;
  const c=document.createElement("canvas");c.width=c.height=s;const x=c.getContext("2d",{willReadFrequently:true})!;x.drawImage(img,0,0,s,s);
  const p=x.getImageData(0,0,s,s).data,L=new Float32Array(s*s);for(let i=0;i<s*s;i++)L[i]=(p[i*4]+p[i*4+1]+p[i*4+2])/3;
  lights.set(key,L);return L;
}
function fabricFrame(img:HTMLImageElement,matte:HTMLImageElement,s:number,key:string,material:string,mmPerPx:number){
  const id=key+"|"+material,hit=fabricFrames.get(id);if(hit)return hit;
  const c=document.createElement("canvas");c.width=c.height=s;const x=c.getContext("2d",{willReadFrequently:true})!;x.drawImage(img,0,0,s,s);
  const d=x.getImageData(0,0,s,s),p=d.data,m=shirtMask(matte,s,key).getContext("2d")!.getImageData(0,0,s,s).data;
  let sum=0,n=0;for(let q=0;q<p.length;q+=4)if(m[q+3]>200){sum+=(p[q]+p[q+1]+p[q+2])/3;n++;}
  const mean=sum/(n||1);
  // the folds without the weave (about 2 cm blur), for the polyester sheen
  // blurred inside the garment only (blurred garment ÷ blurred matte), so the backdrop never bleeds into the edges
  const blurred=(src:CanvasImageSource)=>{const c2=document.createElement("canvas");c2.width=c2.height=s;const x2=c2.getContext("2d",{willReadFrequently:true})!;x2.filter=`blur(${Math.max(2,Math.round(20/mmPerPx))}px)`;x2.drawImage(src,0,0,s,s);return x2.getImageData(0,0,s,s).data;};
  const cut=document.createElement("canvas");cut.width=cut.height=s;const cx2=cut.getContext("2d")!;cx2.drawImage(img,0,0,s,s);cx2.globalCompositeOperation="destination-in";cx2.drawImage(shirtMask(matte,s,key),0,0);
  const bi=blurred(cut),bm=blurred(shirtMask(matte,s,key)),bp=new Float32Array(s*s*4);for(let q=0;q<bp.length;q+=4){const w=Math.max(bm[q+3],1)/255;for(let k=0;k<3;k++)bp[q+k]=bi[q+k]/w;}
  const F=feelField(material,s,mmPerPx);
  for(let y=0;y<s;y++)for(let i=0;i<s;i++){const q=(y*s+i)*4,on=m[q+3]/255;if(!on)continue;
    // A pixel here is about 2 mm: average 3×3 samples so the pattern does not alias into moiré.
    let g=F[y*s+i];if(g!==g){g=0;for(let sy=0;sy<3;sy++)for(let sx=0;sx<3;sx++)g+=garmentFeel(material,(i+(sx+.5)/3)*mmPerPx,(y+(sy+.5)/3)*mmPerPx);F[y*s+i]=g;}
    const lum=(p[q]+p[q+1]+p[q+2])/3;const broad=(bp[q]+bp[q+1]+bp[q+2])/3;for(let k=0;k<3;k++)p[q+k]+=(garmentShade(material,p[q+k],lum,mean,g/9,broad)-p[q+k])*on;}
  x.putImageData(d,0,0);fabricFrames.set(id,c);return c;
}

type Spin=Awaited<ReturnType<typeof loadSpin>>;
type Box={i:number;l:number;r:number;t:number;b:number;mmx:number;mmy:number};
/** The frame nearest a turn angle (degrees clockwise from the front). */
export function nearestFrame(data:Spin,deg:number){return data.frames.reduce((b,f2,i)=>Math.abs(((f2.angle??i*5)-deg+540)%360-180)<Math.abs(((data.frames[b].angle??b*5)-deg+540)%360-180)?i:b,0);}
const sleeveOf=(side:string)=>side==="leftsleeve"?"left":side==="rightsleeve"?"right":null;
function fillQuads(x:CanvasRenderingContext2D,quads:number[][][]){x.beginPath();for(const q of quads){x.moveTo(q[0][0],q[0][1]);for(const p of q.slice(1))x.lineTo(p[0],p[1]);x.closePath();}x.fill();x.lineWidth=1.2;x.stroke();}
// A garment part in another colour: the part keeps the photo's light and folds (each pixel's brightness against the part's own average).
// The part is given as screen quads from the rig, or as a mask photo cut for this frame (white = the part).
function recolour(x:CanvasRenderingContext2D,s:number,part:number[][][]|HTMLImageElement,matte:HTMLCanvasElement,hex:string){
  const quads=Array.isArray(part)?part:null;if(quads&&!quads.length)return;const m=document.createElement("canvas");m.width=m.height=s;const mx=m.getContext("2d",{willReadFrequently:true})!;
  let edge=[[0,0],[s,s]];
  if(quads){mx.fillStyle=mx.strokeStyle="#fff";fillQuads(mx,quads);edge=quads.flat();}
  else{mx.drawImage(part as HTMLImageElement,0,0,s,s);const d=mx.getImageData(0,0,s,s),p=d.data;let t=s,b=0,l=s,r=0;
    for(let q=0;q<p.length;q+=4){p[q+3]=p[q];if(p[q]>8){const i=q/4,y=Math.floor(i/s),x2=i%s;t=Math.min(t,y);b=Math.max(b,y);l=Math.min(l,x2);r=Math.max(r,x2);}}
    if(b<t)return;mx.putImageData(d,0,0);edge=[[l,t],[r,b]];}
  mx.globalCompositeOperation="destination-in";mx.drawImage(matte,0,0);
  const xs=edge.map(p=>p[0]),ys=edge.map(p=>p[1]),bx=Math.max(0,Math.floor(Math.min(...xs))-2),by=Math.max(0,Math.floor(Math.min(...ys))-2),bw=Math.min(s,Math.ceil(Math.max(...xs))+2)-bx,bh=Math.min(s,Math.ceil(Math.max(...ys))+2)-by;
  if(bw<=0||bh<=0)return;const mk=mx.getImageData(bx,by,bw,bh).data,d=x.getImageData(bx,by,bw,bh),p=d.data;
  let sum=0,n=0;for(let q=0;q<p.length;q+=4)if(mk[q+3]>128){sum+=p[q]+p[q+1]+p[q+2];n++;}if(!n)return;const mean=sum/n/3,rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  for(let q=0;q<p.length;q+=4){const a=mk[q+3]/255;if(!a)continue;const k=1+((p[q]+p[q+1]+p[q+2])/3/(mean||1)-1)*.8;for(let c=0;c<3;c++)p[q+c]+=(Math.min(255,rgb[c]*k+(rgb[c]<40?18*(k-1):0))-p[q+c])*a;}
  x.putImageData(d,bx,by);
}
// One triangle of a picture mapped onto three screen points (affine), clipped to the triangle.
function tri(x:CanvasRenderingContext2D,img:CanvasImageSource,s:number[][],d:number[][]){
  const [[x0,y0],[x1,y1],[x2,y2]]=s,[[u0,v0],[u1,v1],[u2,v2]]=d,den=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(!den)return;
  const a=((u1-u0)*(y2-y0)-(u2-u0)*(y1-y0))/den,b=((v1-v0)*(y2-y0)-(v2-v0)*(y1-y0))/den,c=((u2-u0)*(x1-x0)-(u1-u0)*(x2-x0))/den,e=((v2-v0)*(x1-x0)-(v1-v0)*(x2-x0))/den;
  const cx=(u0+u1+u2)/3,cy=(v0+v1+v2)/3,grow=(p:number[])=>{const dx=p[0]-cx,dy=p[1]-cy,l=Math.hypot(dx,dy)||1;return [p[0]+dx/l*.6,p[1]+dy/l*.6];};
  x.save();x.beginPath();const g=d.map(grow);x.moveTo(g[0][0],g[0][1]);x.lineTo(g[1][0],g[1][1]);x.lineTo(g[2][0],g[2][1]);x.closePath();x.clip();
  x.transform(a,b,c,e,u0-a*x0-c*y0,v0-b*x0-e*y0);x.drawImage(img,0,0);x.restore();
}
/** Draws one frame: the photo (with fabric), part colours, then the prints on the body and sleeves. Returns where body prints landed. */
export function paint(c:HTMLCanvasElement,data:Spin,frame:number,{colour,material,assets,surface,trims}:{colour:string;material:string;assets:Asset[];surface:Surface;trims?:{collar?:string;cuffs?:string}}):Box[]{
  const x=c.getContext("2d")!,f=data.frames[frame],s=data.size;
  x.clearRect(0,0,s,s);x.drawImage(material?fabricFrame(data.images[frame],data.mattes[frame],s,colour+":"+frame,material,520/data.frames[0].torso):data.images[frame],0,0,s,s);
  const ref=data.frames[0],profile=data.frames.reduce((m,y)=>y.torso<m.torso?y:m),angle=f.angle??frame*5,rig=data.section&&data.rig,axis=data.section?.axis??f.cx,dy=f.top-ref.top,px=ref.torso/(data.chest_mm??425);
  const matte=shirtMask(data.mattes[frame],s,colour+":"+frame);
  const visibleSleeves=rig?(["left","right"] as const).flatMap(side=>sleeveQuads(rig,side,angle,{axis,dy,section:data.section})):[];
  if(rig&&trims?.collar)recolour(x,s,data.collars?.[frame]??collarQuads(rig,angle,{axis,dy}),matte,trims.collar);
  if(rig&&trims?.cuffs){const t0=1-(rig.sleeve.cuff_mm??22)*px/sleeveTube(rig,"left").length;recolour(x,s,(["left","right"] as const).flatMap(side=>sleeveQuads(rig,side,angle,{axis,dy,section:data.section,t0,t1:1.05,nt:4})),matte,trims.cuffs);}
  const out:Box[]=[];
  if(!assets.length)return out;  // nothing printed: the photo (with fabric) is the whole frame
  // Prints are drawn on a layer that is then cut to the shirt's outline, so a print near the turning edge wraps out of view instead of floating past it.
  const layer=document.createElement("canvas");layer.width=layer.height=s;const l=layer.getContext("2d")!;
  const shade:{l:number;r:number;t:number;b:number}[]=[];
  for(const [ai,a] of assets.entries()){
    if(sleeveOf(a.side))continue;
    const area=a.side==="back"?surface.back:surface.front;if(!area)continue;
    const side=a.side==="back"?"back":"front";
    const strips=data.section?sectionStrips({angle,side,placement:a,area,frame:f,front:ref,chestMm:data.chest_mm,printTopMm:data.print_top_mm,section:data.section})
      :spinLogoStrips({angle,side,placement:a,area,frame:f,front:ref,profile,chestMm:data.chest_mm,box:data.box,printTopMm:data.print_top_mm});
    // Draw from a copy already reduced to about the on-screen size (high-quality halving), not the 1024 px look image.
    const img=strips.length?fitted(a.image,strips.reduce((s:number,t:{dw:number})=>s+t.dw,0),strips[0].dh):a.image;
    if(strips.length){const lft=Math.min(...strips.map((t:{dx:number})=>t.dx)),rgt=Math.max(...strips.map((t:{dx:number;dw:number})=>t.dx+t.dw)),wide=strips.reduce((s:number,t:{dw:number})=>s+t.dw,0);
      out.push({i:ai,l:lft,r:rgt,t:strips[0].dy,b:strips[0].dy+strips[0].dh,mmx:a.w/(wide||1),mmy:a.h/(strips[0].dh||1)});}
    l.imageSmoothingEnabled=true;l.imageSmoothingQuality="high";
    for(const strip of strips){
      l.globalAlpha=strip.alpha;l.drawImage(img,strip.sx*img.width,0,strip.sw*img.width,img.height,strip.dx,strip.dy,strip.dw,strip.dh);
    }
  }
  l.globalAlpha=1;
  // A sleeve turned toward the camera covers the chest beside it (prints used to show on top of the sleeve, as if floating).
  if(visibleSleeves.length&&out.length){l.globalCompositeOperation="destination-out";l.fillStyle=l.strokeStyle="#000";fillQuads(l,visibleSleeves);l.globalCompositeOperation="source-over";}
  shade.push(...out);
  // Sleeve prints (pilot): the artwork, turned, is laid on the sleeve tube as a 12×12 mesh; cells facing away or behind the body are skipped.
  if(rig&&surface.sleeve)for(const a of assets){const side=sleeveOf(a.side);if(!side)continue;
    const t=(a.rot??0)*Math.PI/180,bw=Math.abs(a.w*Math.cos(t))+Math.abs(a.h*Math.sin(t)),bh=Math.abs(a.w*Math.sin(t))+Math.abs(a.h*Math.cos(t)),K=6;
    const art=document.createElement("canvas");art.width=Math.max(1,Math.round(bw*K));art.height=Math.max(1,Math.round(bh*K));const ax=art.getContext("2d")!;
    ax.translate(art.width/2,art.height/2);ax.rotate(t);ax.drawImage(fitted(a.image,a.w*K,a.h*K),-a.w*K/2,-a.h*K/2,a.w*K,a.h*K);
    const x0=a.x+a.w/2-bw/2,y0=a.y+a.h/2-bh/2,N=12,grid:({x:number;y:number;ok:boolean})[][]=[];
    for(let j=0;j<=N;j++){grid.push([]);for(let i=0;i<=N;i++){const q=sleevePrintPoint(rig,side,x0+bw*i/N-surface.sleeve.w/2,y0+bh*j/N+poloSleeve.top_mm,px,angle);
      grid[j].push({x:axis+q.x,y:q.y+dy,ok:q.facing>.05&&q.w>torsoDepth(data.section,q.y,angle,q.x)});}}
    let lft=s,rgt=0,top=s,bot=0;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const p=[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]];if(!p.every(v=>v.ok))continue;
      const src=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,v])=>[u*art.width/N,v*art.height/N]),dst=p.map(v=>[v.x,v.y]);
      tri(l,art,[src[0],src[1],src[2]],[dst[0],dst[1],dst[2]]);tri(l,art,[src[0],src[2],src[3]],[dst[0],dst[2],dst[3]]);
      for(const v of dst){lft=Math.min(lft,v[0]);rgt=Math.max(rgt,v[0]);top=Math.min(top,v[1]);bot=Math.max(bot,v[1]);}}
    if(rgt>lft)shade.push({l:lft,r:rgt,t:top,b:bot});
  }
  l.globalCompositeOperation="destination-in";l.drawImage(matte,0,0);
  // Owner request 2026-11-26: the print takes the shirt's light and folds, as in Mockups (relative to the shirt's own brightness under the print).
  const L=frameLight(data.images[frame],s,colour+":"+frame);
  // Only the rectangle that holds prints is read and shaded (was the whole frame: the main cause of drag lag).
  const bx=shade.length?Math.max(0,Math.floor(Math.min(...shade.map(b=>b.l))-2)):0,by=shade.length?Math.max(0,Math.floor(Math.min(...shade.map(b=>b.t))-2)):0;
  const bw=shade.length?Math.min(s,Math.ceil(Math.max(...shade.map(b=>b.r))+2))-bx:0,bh=shade.length?Math.min(s,Math.ceil(Math.max(...shade.map(b=>b.b))+2))-by:0;
  const d=bw>0&&bh>0?l.getImageData(bx,by,bw,bh):null,p=d?.data;let sum=0,n=0;
  if(d&&p){for(let y=0;y<bh;y++)for(let x2=0;x2<bw;x2++)if(p[(y*bw+x2)*4+3]>8){sum+=L[(by+y)*s+bx+x2];n++;}}
  if(d&&p&&n){const mean=sum/n,at=(i:number)=>L[Math.max(0,Math.min(s*s-1,i))];
    for(let y=0;y<bh;y++)for(let x2=0;x2<bw;x2++){const q=(y*bw+x2)*4;if(p[q+3]<=8)continue;const i=(by+y)*s+bx+x2,local=(at(i-4)+at(i+4)+at(i-4*s)+at(i+4*s))/4,k=inkLight(L[i],local,mean);p[q]=Math.min(255,p[q]*k);p[q+1]=Math.min(255,p[q+1]*k);p[q+2]=Math.min(255,p[q+2]*k);}
    l.globalCompositeOperation="source-over";l.putImageData(d,bx,by);}
  x.drawImage(layer,0,0);
  return out;
}
// fixed: show one shaped view (0 front, 90 left side, 180 back, 270 right side) without turning controls.
// onEdit (owner request 2026-12-17): drag a print on the photo to move it, or its corner to resize it, as on the Design canvas.
type Rect={x:number;y:number;w:number;h:number};
function PhotoSpin({colour="tee-spin-v1/white",assets,surface,material="",fixed,thumb=false,selected,locked,playing=false,onStop,onEdit,trims,turnTo}:{turnTo?:{deg:number};trims?:{collar?:string;cuffs?:string};fixed?:number;playing?:boolean;onStop?:()=>void;thumb?:boolean;colour?:string;material?:string;assets:Asset[];surface:Surface;selected?:number;locked?:boolean[];onEdit?:(index:number,rect:Rect,resize:boolean,shift:boolean)=>void}){
  const canvas=useRef<HTMLCanvasElement>(null),drag=useRef<{x:number;deg:number}|null>(null);
  // Where each print landed in the last drawn frame (photo pixels) and how many mm one pixel is across it.
  const boxes=useRef<{i:number;l:number;r:number;t:number;b:number;mmx:number;mmy:number}[]>([]),edit=useRef<{i:number;x:number;y:number;start:Rect;resize:boolean;mmx:number;mmy:number}|null>(null);
  const [data,setData]=useState<Awaited<ReturnType<typeof loadSpin>>|null>(null),[deg,setDegState]=useState(0),[error,setError]=useState("");
  // Clockwise degrees from the front (seen from above); 360 stays 360 instead of jumping to 0.
  const frame=data?nearestFrame(data,fixed??deg%360):0;
  const setDeg=(d:number)=>{onStop?.();setDegState(Math.min(360,Math.max(0,Math.round(d/5)*5)));};
  const wrap=(d:number)=>{const w=((d%360)+360)%360;return w===0&&d>0?360:w;};
  // A view button turns the 360° view to its angle; turning by hand carries on from there.
  useEffect(()=>{if(turnTo)setDegState(turnTo.deg);},[turnTo]);
  useEffect(()=>{let on=true;loadSpin(colour).then(d=>{if(on)setData(d);}).catch(e=>{if(on)setError(e.message);});return()=>{on=false;};},[colour]);
  // Dragging felt jerky because each new angle computed its fabric texture on the spot: prepare the other frames
  // while the browser is idle, starting next to the current angle.
  useEffect(()=>{
    if(!data||!material||fixed!==undefined)return;
    let k=0,stop=false;const idle=(cb:()=>void)=>"requestIdleCallback" in window?requestIdleCallback(cb,{timeout:400}):setTimeout(cb,30);
    const next=()=>{if(stop||k>=72)return;const i=(frame+(k%2?1:-1)*Math.ceil(k/2)+72)%72;k++;
      fabricFrame(data.images[i],data.mattes[i],data.size,colour+":"+i,material,520/data.frames[0].torso);idle(next);};
    idle(next);return()=>{stop=true;};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[data,material,colour,fixed]);
  useEffect(()=>{
    const c=canvas.current;if(!c||!data)return;
    boxes.current=paint(c,data,frame,{colour,material,assets,surface,trims});
    const x=c.getContext("2d")!,box=onEdit&&fixed===undefined?boxes.current.find(b=>b.i===selected):undefined;
    if(box){x.save();x.strokeStyle="#2563eb";x.lineWidth=1.5;x.setLineDash([5,4]);x.strokeRect(box.l-3,box.t-3,box.r-box.l+6,box.b-box.t+6);x.setLineDash([]);x.fillStyle="#2563eb";x.fillRect(box.r-2,box.b-2,10,10);x.restore();}
  },[data,frame,assets,surface,material,colour,fixed,selected,onEdit,trims]);
  const turn=(n:number)=>{onStop?.();setDegState(d=>wrap(d-n*5));};
  // Autoplay: one 5° photo step about every 90 ms (a full turn in about 6.5 s) until stopped.
  useEffect(()=>{if(!playing||!data||fixed!==undefined)return;const t=setInterval(()=>setDegState(d=>d>=360?5:d+5),90);return()=>clearInterval(t);},[playing,data,fixed]);
  // Clockwise degrees shown to the customer; typed values snap to the nearest 5° photo.
  const photoPoint=(e:PointerEvent<HTMLCanvasElement>)=>{const r=e.currentTarget.getBoundingClientRect(),k=(data?.size??720)/r.width;return {x:(e.clientX-r.left)*k,y:(e.clientY-r.top)*k};};
  function grab(e:PointerEvent<HTMLCanvasElement>){
    if(!onEdit)return false;const p=photoPoint(e);
    const hit=[...boxes.current].reverse().find(b=>!locked?.[b.i]&&p.x>=b.l-4&&p.x<=b.r+12&&p.y>=b.t-4&&p.y<=b.b+12);if(!hit)return false;
    const a=assets[hit.i];edit.current={i:hit.i,x:p.x,y:p.y,start:{x:a.x,y:a.y,w:a.w,h:a.h},resize:p.x>=hit.r-4&&p.y>=hit.b-4&&(p.x>hit.r||p.y>hit.b),mmx:hit.mmx,mmy:hit.mmy};
    onEdit(hit.i,edit.current.start,false,false);return true;
  }
  const pending=useRef<{rect:Rect;i:number;resize:boolean;shift:boolean}|null>(null),tick=useRef(0);
  useEffect(()=>()=>cancelAnimationFrame(tick.current),[]);
  function move(e:PointerEvent<HTMLCanvasElement>){
    const g=edit.current;if(g&&onEdit){const p=photoPoint(e),dx=(p.x-g.x)*g.mmx,dy=(p.y-g.y)*g.mmy;
      // Pointer events come faster than the shirt can be redrawn: apply only the latest position once per frame.
      pending.current={i:g.i,rect:g.resize?{...g.start,w:Math.max(1,g.start.w+dx),h:Math.max(1,g.start.h+dy)}:{...g.start,x:g.start.x+dx,y:g.start.y+dy},resize:g.resize,shift:e.shiftKey};
      if(!tick.current)tick.current=requestAnimationFrame(()=>{tick.current=0;const q=pending.current;pending.current=null;if(q)onEdit(q.i,q.rect,q.resize,q.shift);});return;}
    const d=drag.current;if(!d)return;const r=e.currentTarget.getBoundingClientRect();setDegState(wrap(d.deg+Math.round((e.clientX-d.x)/(r.width/72*1.2))*5));}
  if(error)return <p role="alert">{error}</p>;
  if(!data)return <div className="dt-loading"><Spinner label="Loading 360° photos"/></div>;
  if(fixed!==undefined)return <canvas ref={canvas} width={data.size} height={data.size} className={`design-photo${thumb?"":" spin-still"}`} role="img" aria-label={`Shaped view at ${fixed} degrees`}/>;
  return <div className="spin-view">
    <canvas ref={canvas} width={data.size} height={data.size} className="design-photo spin-canvas" role="img" tabIndex={0} aria-label={`360 degree view, ${frame*5} degrees. Drag or use the arrow keys to turn.`}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);onStop?.();if(!grab(e))drag.current={x:e.clientX,deg};}} onPointerMove={move} onPointerUp={()=>{drag.current=null;edit.current=null;}} onPointerCancel={()=>{drag.current=null;edit.current=null;}}
      onKeyDown={e=>{if(e.key==="ArrowLeft"){e.preventDefault();turn(1);}if(e.key==="ArrowRight"){e.preventDefault();turn(-1);}}}/>
    <div className="spin-dial" aria-label="Turn">
      <button type="button" className="spin-step" aria-label="Turn 15° anticlockwise" onClick={()=>turn(3)}><Icon name="minus" /></button>
      <div className="spin-track"><input type="range" min={0} max={360} step={5} value={deg} style={{["--pct" as string]:`${deg/3.6}%`}} aria-label="Turn angle" aria-valuetext={`${deg} degrees`} onChange={e=>setDeg(e.target.valueAsNumber)}/>
        <div className="spin-ticks">{([[0,"Front"],[90,"Right"],[180,"Back"],[270,"Left"],[360,"Front"]] as const).map(([d,name])=><button key={d} type="button" aria-pressed={deg===d} aria-label={`Turn to ${name.toLowerCase()} (${d}°)`} onClick={()=>setDeg(d)}>{name}</button>)}</div></div>
      <button type="button" className="spin-step" aria-label="Turn 15° clockwise" onClick={()=>turn(-3)}><Icon name="plus" /></button>
      <Info align="end">{onEdit?"Drag the shirt or the slider to turn it. Unlock an artwork on the right to drag it on the photo, or its corner to resize it.":"Drag the shirt or the slider to turn it. Appearance only; the logo position on turned views is approximate."}</Info>
      <label className="spin-deg"><input type="number" min={0} max={360} step={5} value={deg} aria-label="Angle in degrees" onChange={e=>{if(Number.isFinite(e.target.valueAsNumber))setDeg(e.target.valueAsNumber);}}/>°</label>
    </div>
  </div>;
}
// A style with a real 3D model (model.json next to its photos) is shown from the model; the others keep the photos.
export function SpinView({alignment,...props}:Parameters<typeof PhotoSpin>[0]&{alignment?:FlatAlignment}){
  const [spec,setSpec]=useState<ModelSpec|null|undefined>(undefined),colour=props.colour??"tee-spin-v1/white";
  useEffect(()=>{let on=true;setSpec(undefined);void loadModelSpec(colour).then(s=>{if(on)setSpec(s);});return()=>{on=false;};},[colour]);
  if(spec===undefined)return <div className="dt-loading"><Spinner label="Loading 360° view"/></div>;
  return spec?<ModelView {...props} spec={spec} alignment={alignment}/>:<PhotoSpin {...props}/>;
}
