"use client";
import {useEffect,useRef,useState} from "react";
import type {PointerEvent} from "react";
import {spinFor} from "../../../lib/spin-sets";
import {cropFor,cutout} from "../../../lib/showroom";

// 24 of the 72 photos (15° apart): smooth enough to turn by hand at a third of the download.
const STEPS=24;
type Frames=HTMLCanvasElement[];
const cache=new Map<string,Promise<Frames>>();
const picture=(src:string)=>new Promise<HTMLImageElement>((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>fail(new Error("Photo failed to load"));i.src=src;});
async function load(set:string){
  const base=`/design-templates/${set}`,meta=await fetch(`${base}/frames.json`).then(r=>{if(!r.ok)throw new Error("Photos unavailable");return r.json() as Promise<{size:number;direction?:number;frames:unknown[]}>;});
  const [left,top,size]=cropFor(set)??[0,0,meta.size],n=meta.frames.length;
  return Promise.all(Array.from({length:STEPS},async(_,k)=>{
    const i=k*n/STEPS,name=String(meta.direction===-1?(n-i)%n:i).padStart(2,"0");
    const [photo,matte]=await Promise.all([picture(`${base}/${name}.webp`),picture(`${base}/m${name}.png`)]);
    const c=document.createElement("canvas");c.width=c.height=size;const x=c.getContext("2d",{willReadFrequently:true})!;
    x.drawImage(matte,-left,-top);const m=x.getImageData(0,0,size,size).data;
    x.clearRect(0,0,size,size);x.drawImage(photo,-left,-top);const d=x.getImageData(0,0,size,size);
    // Same matte tightening as tools/build_showroom_cutouts.mjs, so the outline does not jump when the photo turns.
    for(let q=0;q<m.length;q+=4)d.data[q+3]=m[q]*1.7-110;
    x.putImageData(d,0,0);return c;
  }));
}
function framesFor(set:string){let p=cache.get(set);if(!p){p=load(set);p.catch(()=>cache.delete(set));cache.set(set,p);}return p;}

// The cut-out shows at once; the turning photos are downloaded only when the shopper asks to turn the garment.
export function Turntable({style,colour,alt,lang}:{style:string;colour:string;alt:string;lang:"en"|"vi"}){
  const set=spinFor(style,colour)!,canvas=useRef<HTMLCanvasElement>(null),drag=useRef<{x:number;step:number}|null>(null);
  const [wanted,setWanted]=useState(false),[frames,setFrames]=useState<{set:string;list:Frames}|null>(null),[failed,setFailed]=useState(false);
  const [step,setStep]=useState(0),[playing,setPlaying]=useState(false);
  const ready=frames?.set===set,list=ready?frames.list:null;
  useEffect(()=>{if(!wanted)return;let on=true;setFailed(false);framesFor(set).then(l=>{if(on)setFrames({set,list:l});}).catch(()=>{if(on){setFailed(true);setWanted(false);setPlaying(false);}});return()=>{on=false;};},[wanted,set]);
  useEffect(()=>{const c=canvas.current,f=list?.[step];if(!c||!f)return;c.width=f.width;c.height=f.height;c.getContext("2d")!.drawImage(f,0,0);},[list,step]);
  useEffect(()=>{if(!playing||!ready)return;const t=setInterval(()=>setStep(s=>(s+1)%STEPS),90);return()=>clearInterval(t);},[playing,ready]);
  const turnTo=(s:number)=>{setWanted(true);setPlaying(false);setStep(((s%STEPS)+STEPS)%STEPS);};
  const down=(e:PointerEvent<HTMLDivElement>)=>{setWanted(true);setPlaying(false);drag.current={x:e.clientX,step};e.currentTarget.setPointerCapture(e.pointerId);};
  const move=(e:PointerEvent<HTMLDivElement>)=>{const d=drag.current;if(d)turnTo(d.step-Math.round((e.clientX-d.x)/(e.currentTarget.clientWidth/STEPS)));};
  return <>
    <div className="pd-garment" data-loading={wanted&&!ready||undefined} onPointerDown={down} onPointerMove={move} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
      <img src={cutout(style,colour)!} alt={alt} width="560" height="560" draggable={false} hidden={ready}/>
      <canvas ref={canvas} role="img" aria-label={alt} hidden={!ready}/>
    </div>
    <div className="pd-turn">
      <button type="button" aria-pressed={playing} onClick={()=>{setWanted(true);setPlaying(v=>!v);}}>{playing?(lang==="vi"?"Dừng":"Stop"):(lang==="vi"?"Xoay 360°":"Turn 360°")}</button>
      <input type="range" min="0" max={STEPS-1} value={step} aria-label={lang==="vi"?"Xoay sản phẩm":"Turn the garment"} aria-valuetext={`${step*360/STEPS}°`} onChange={e=>turnTo(Number(e.target.value))}/>
      <span role="status">{failed?(lang==="vi"?"Không tải được ảnh 360°. Vui lòng thử lại.":"Could not load the 360° photos. Try again."):wanted&&!ready?(lang==="vi"?"Đang tải ảnh 360°…":"Loading 360° photos…"):(lang==="vi"?"Kéo để xoay":"Drag to turn")}</span>
    </div>
  </>;
}
