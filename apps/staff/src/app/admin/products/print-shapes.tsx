"use client";
import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import {useEffect,useRef,useState} from "react";
import {inside,type Shape} from "../../../../../../packages/domain/design/shapes";
import {noPrintZones} from "../../../../../../packages/domain/design/no-print";
import outlines from "../../../../../../packages/domain/design/shape-outlines.json";

// S19 (owner decision 2026-12-07): Sales Admin draws where customers may print (green) and may not (red) on one side
// of this product. Points are millimetres from the print area's top centre; the dashed frame is the largest print area.
type Pt=number[];
type Frame={origin:number[];u:number[];v:number[]};
const TOOLS={edit:"Select / edit",rect:"Rectangle",ellipse:"Ellipse",poly:"Polygon",free:"Freehand",line:"Line"} as const;
type Tool=keyof typeof TOOLS;
const rectPts=(x:number,y:number,w:number,h:number):Pt[]=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const segDist=(p:Pt,a:Pt,b:Pt)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);};
// Ramer–Douglas–Peucker: thin a hand-drawn line to its corners.
const rdp=(pts:Pt[],eps:number):Pt[]=>{if(pts.length<3)return pts;let m=0,k=0;for(let i=1;i<pts.length-1;i++){const d=segDist(pts[i],pts[0],pts[pts.length-1]);if(d>m){m=d;k=i;}}return m>eps?[...rdp(pts.slice(0,k+1),eps).slice(0,-1),...rdp(pts.slice(k),eps)]:[pts[0],pts[pts.length-1]];};
console.assert(rdp([[0,0],[1,.01],[2,0],[2,2]],.5).length===3&&segDist([1,1],[0,0],[2,0])===1,"print-shapes geometry self-check");
// The machine's first drawing: the garment body found on the style's photo, plus the style's buttons, zips and pockets.
export function proposal(style:string|null|undefined,side:"Front"|"Back",w:number,h:number):Shape[]{
  const body=(outlines as Record<string,{outline:number[][]}>)[`${style}/${side}`]?.outline;
  return [...(body?[{side,mode:"allow" as const,label:"Garment body",points:body}]:[]),...noPrintZones(style,side,w,h).map(z=>({side,mode:"block" as const,label:z.label,points:rectPts(z.x_mm-w/2,z.y_mm,z.width_mm,z.height_mm)}))];
}
export function PrintShapes({side,area,photos,shapes,suggest,onChange}:{side:"Front"|"Back";area:{w:number;h:number};photos:{material:string;color:string;asset_id:string;frame:Frame}[];shapes:Shape[];suggest:()=>Shape[];onChange:(shapes:Shape[])=>void}){
  const canvas=useRef<HTMLCanvasElement>(null),[tool,setTool]=useState<Tool>("edit"),[mode,setMode]=useState<"allow"|"block">("allow"),[thick,setThick]=useState(30),[sel,setSel]=useState<number|null>(null),[img,setImg]=useState<HTMLImageElement|null>(null),[pick,setPick]=useState("");
  const photo=photos.find(x=>x.asset_id===pick)??photos[0];
  // Pointer handlers read the latest props and state through this ref, so they are attached once.
  const live=useRef({shapes,tool,mode,thick,sel,onChange});live.current={shapes,tool,mode,thick,sel,onChange};
  const view=useRef({k:1,ox:0,oy:0,fit:1}),redraw=useRef(()=>{}),refit=useRef(()=>{});
  useEffect(()=>{setImg(null);if(!photo)return;const i=new Image();i.onload=()=>setImg(i);i.src=`/api/admin/products/images/${photo.asset_id}`;return()=>{i.onload=null;};},[photo?.asset_id]);
  useEffect(()=>{
    const cv=canvas.current!,g=cv.getContext("2d")!;
    // World pixels: the photo's own pixels, or 1 px per mm on a blank sheet when the product has no calibrated photo.
    const world=img&&photo?{w:img.width,h:img.height,sx:photo.frame.u[0]*img.width/300,sy:photo.frame.v[1]*img.height/400,cx:(photo.frame.origin[0]+photo.frame.u[0]/2)*img.width,top:photo.frame.origin[1]*img.height}:{w:area.w+160,h:area.h+160,sx:1,sy:1,cx:area.w/2+80,top:80};
    const px=(p:Pt):[number,number]=>[world.cx+p[0]*world.sx,world.top+p[1]*world.sy];
    const toMm=(e:PointerEvent|MouseEvent):Pt=>{const r=cv.getBoundingClientRect(),v=view.current;return [((e.clientX-r.left-v.ox)/v.k-world.cx)/world.sx,((e.clientY-r.top-v.oy)/v.k-world.top)/world.sy];};
    const frame=rectPts(-area.w/2,0,area.w,area.h);
    let drag:{pan?:number[];make?:Pt;v?:number;move?:Pt}|null=null,draft:Pt[]|null=null,work:Shape[]|null=null;  // work: shapes being dragged, committed on release
    const path=(pts:Pt[])=>{g.beginPath();pts.forEach((p,i)=>g[i?"lineTo":"moveTo"](...px(p)));g.closePath();};
    const draw=()=>{const r=cv.getBoundingClientRect(),v=view.current,list=work??live.current.shapes,s=live.current.sel;
      if(cv.width!==Math.floor(r.width)||cv.height!==Math.floor(r.height)){cv.width=Math.floor(r.width);cv.height=Math.floor(r.height);}
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(v.k,0,0,v.k,v.ox,v.oy);
      if(img)g.drawImage(img,0,0);else{g.fillStyle="#fff";g.fillRect(0,0,world.w,world.h);}
      const lw=(n:number)=>n/v.k,allow=list.filter(x=>x.mode==="allow");
      g.save();path(frame);g.clip();g.fillStyle="rgba(46,160,67,.28)";if(allow.length)for(const x of allow){path(x.points);g.fill();}else{path(frame);g.fill();}g.restore();
      for(const x of list.filter(x=>x.mode==="block")){path(x.points);g.fillStyle="rgba(229,57,53,.4)";g.fill();}
      list.forEach((x,i)=>{path(x.points);g.lineWidth=lw(i===s?3:1.5);g.strokeStyle=x.mode==="allow"?"#1b7f37":"#c62828";g.stroke();});
      path(frame);g.setLineDash([lw(8),lw(5)]);g.lineWidth=lw(2);g.strokeStyle="#ff9800";g.stroke();g.setLineDash([]);
      if(s!==null&&list[s])for(const p of list[s].points){g.beginPath();g.arc(...px(p),lw(7),0,7);g.fillStyle="#fff";g.fill();g.lineWidth=lw(2);g.strokeStyle="#1b2430";g.stroke();}
      if(draft){g.beginPath();draft.forEach((p,i)=>g[i?"lineTo":"moveTo"](...px(p)));g.lineWidth=lw(2);g.strokeStyle="#1565c0";g.stroke();}
    };
    const fit=()=>{const r=cv.getBoundingClientRect(),k=Math.min(r.width/world.w,r.height/world.h);view.current={k,fit:k,ox:(r.width-world.w*k)/2,oy:(r.height-world.h*k)/2};draw();};
    redraw.current=draw;refit.current=fit;fit();
    const commit=(list:Shape[],select:number|null=live.current.sel)=>{setSel(select);live.current.sel=select;live.current.onChange(list.map(x=>({...x,points:x.points.map(p=>[Math.round(p[0]),Math.round(p[1])])})));};
    const add=(pts:Pt[])=>{if(pts.length>=3)commit([...live.current.shapes,{side,mode:live.current.mode,label:"",points:pts.slice(0,200)}],live.current.shapes.length);};
    const shapeOf=(t:Tool,a:Pt,b:Pt):Pt[]=>{const x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]),w=Math.abs(b[0]-a[0]),h=Math.abs(b[1]-a[1]);
      if(t==="rect")return rectPts(x,y,w,h);
      if(t==="ellipse")return Array.from({length:32},(_,i)=>[x+w/2+w/2*Math.cos(i/16*Math.PI),y+h/2+h/2*Math.sin(i/16*Math.PI)]);
      const d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/d*live.current.thick/2,(b[0]-a[0])/d*live.current.thick/2];  // line: a band of the given thickness
      return [[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]],[b[0]-n[0],b[1]-n[1]],[a[0]-n[0],a[1]-n[1]]];};
    const close=(mm:number)=>mm*world.sx*view.current.k;
    const down=(e:PointerEvent)=>{const p=toMm(e),{tool,shapes,sel}=live.current,v=view.current;cv.setPointerCapture(e.pointerId);
      if(e.button===1||(e.button===2&&tool!=="edit")){drag={pan:[e.clientX-v.ox,e.clientY-v.oy]};return;}
      if(tool==="poly"){draft=[...(draft??[]),p];draw();return;}
      if(tool!=="edit"){drag={make:p};draft=[p];return;}
      const hs=sel!==null&&shapes[sel]?shapes[sel].points:[],at=hs.findIndex(q=>close(Math.hypot(p[0]-q[0],p[1]-q[1]))<10);
      if(at>=0){if(e.button===2){if(hs.length>3)commit(shapes.map((x,i)=>i===sel?{...x,points:x.points.filter((_,j)=>j!==at)}:x));return;}work=structuredClone(shapes);drag={v:at};return;}
      let hit:number|null=null;for(let i=shapes.length-1;i>=0;i--)if(inside(p,shapes[i].points)){hit=i;break;}
      setSel(hit);live.current.sel=hit;if(hit===null)drag={pan:[e.clientX-v.ox,e.clientY-v.oy]};else{work=structuredClone(shapes);drag={move:p};}draw();};
    const move=(e:PointerEvent)=>{if(!drag)return;const p=toMm(e),{tool,sel}=live.current;
      if(drag.pan){view.current.ox=e.clientX-drag.pan[0];view.current.oy=e.clientY-drag.pan[1];}
      else if(drag.make)draft=tool==="free"?[...(draft??[]),p]:[...shapeOf(tool,drag.make,p),shapeOf(tool,drag.make,p)[0]];
      else if(work&&sel!==null&&drag.v!==undefined)work[sel].points[drag.v]=p;
      else if(work&&sel!==null&&drag.move){const dx=p[0]-drag.move[0],dy=p[1]-drag.move[1];drag.move=p;work[sel].points=work[sel].points.map(q=>[q[0]+dx,q[1]+dy]);}
      draw();};
    const up=()=>{if(!drag)return;const d=drag;drag=null;
      if(d.make&&draft){const pts=live.current.tool==="free"?rdp(draft,3):draft.slice(0,-1);draft=null;add(pts);}
      else if(work){const w=work;work=null;commit(w);}
      draw();};
    const dbl=(e:MouseEvent)=>{const p=toMm(e),{tool,shapes,sel}=live.current;
      if(tool==="poly"&&draft){const pts=draft.slice(0,-1);draft=null;add(pts);return;}
      if(tool==="edit"&&sel!==null&&shapes[sel]&&shapes[sel].points.length<200){const pts=shapes[sel].points,i=pts.findIndex((a,j)=>close(segDist(p,a,pts[(j+1)%pts.length]))<8);if(i>=0)commit(shapes.map((x,k)=>k===sel?{...x,points:[...pts.slice(0,i+1),p,...pts.slice(i+1)]}:x));}};
    const wheel=(e:WheelEvent)=>{e.preventDefault();const r=cv.getBoundingClientRect(),v=view.current,mx=e.clientX-r.left,my=e.clientY-r.top,k=Math.max(v.fit*.5,Math.min(v.fit*12,v.k*(e.deltaY<0?1.2:1/1.2)));v.ox=mx-(mx-v.ox)*k/v.k;v.oy=my-(my-v.oy)*k/v.k;v.k=k;draw();};
    const menu=(e:Event)=>e.preventDefault(),esc=(e:KeyboardEvent)=>{if(e.key==="Escape"&&draft){draft=null;draw();}};
    cv.addEventListener("pointerdown",down);cv.addEventListener("pointermove",move);cv.addEventListener("pointerup",up);cv.addEventListener("dblclick",dbl);cv.addEventListener("wheel",wheel,{passive:false});cv.addEventListener("contextmenu",menu);window.addEventListener("keydown",esc);window.addEventListener("resize",draw);
    return()=>{cv.removeEventListener("pointerdown",down);cv.removeEventListener("pointermove",move);cv.removeEventListener("pointerup",up);cv.removeEventListener("dblclick",dbl);cv.removeEventListener("wheel",wheel);cv.removeEventListener("contextmenu",menu);window.removeEventListener("keydown",esc);window.removeEventListener("resize",draw);};
  },[img,photo?.asset_id,area.w,area.h,side]);
  useEffect(()=>{redraw.current();});
  const picked=sel!==null?shapes[sel]:undefined,patch=(change:Partial<Shape>)=>onChange(shapes.map((x,i)=>i===sel?{...x,...change}:x));
  return <div className="print-shapes">
    <div className="print-shapes-bar"><strong>{side}</strong>{(Object.keys(TOOLS) as Tool[]).map(t=><button type="button" key={t} aria-pressed={tool===t} onClick={()=>setTool(t)}>{TOOLS[t]}</button>)}
      <label><input type="radio" checked={mode==="allow"} onChange={()=>setMode("allow")}/> New shape: printable</label><label><input type="radio" checked={mode==="block"} onChange={()=>setMode("block")}/> no printing</label>
      {tool==="line"&&<label>Line thickness (mm) <input type="number" min={5} max={500} value={thick} onChange={e=>setThick(e.target.valueAsNumber||30)}/></label>}</div>
    <div className="print-shapes-bar">{photos.length>1&&<label>Photo <select value={photo?.asset_id} onChange={e=>setPick(e.target.value)}>{photos.map(x=><option key={x.asset_id} value={x.asset_id}>{x.material} · {x.color}</option>)}</select></label>}<button type="button" onClick={()=>refit.current()}>Fit to view</button>
      <button type="button" onClick={async ()=>{if(!shapes.length||await confirmDialog(`Replace the ${side.toLowerCase()} shapes with the machine proposal?`)){setSel(null);onChange(suggest());}}}>{shapes.length?"Reset to machine proposal":"Start from machine proposal"}</button>
      {picked&&<><label>Name <input value={picked.label} maxLength={60} onChange={e=>patch({label:e.target.value})}/></label><button type="button" onClick={()=>patch({mode:picked.mode==="allow"?"block":"allow"})}>{picked.mode==="allow"?"Printable → make no-print":"No-print → make printable"}</button><button type="button" onClick={()=>{setSel(null);onChange(shapes.filter((_,i)=>i!==sel));}}>Delete shape</button></>}</div>
    <canvas ref={canvas} className="print-shapes-canvas" style={{cursor:tool==="edit"?"default":"crosshair"}} role="img" aria-label={`${side} print shapes: ${shapes.filter(s=>s.mode==="allow").length} printable, ${shapes.filter(s=>s.mode==="block").length} no-print`}/>
    <p className="pe-hint">{shapes.length?"":"No shapes drawn for this side yet: customers keep the standard rules for this garment style. "}Green = printable, red = no printing, dashed orange = print area ({area.w} × {area.h} mm). Customers can print inside the print area and a green shape, never on red. Wheel zooms; drag empty space to move. Click a shape to select; drag a dot to reshape; double-click an edge to add a dot; right-click a dot to remove it. Polygon: click each corner, double-click to finish.</p>
  </div>;
}
