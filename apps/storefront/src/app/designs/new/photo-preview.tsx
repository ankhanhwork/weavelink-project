"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import type {Configuration} from "../../../../../../packages/domain/design/model";
import {decodeArtwork,loadTemplates,renderPolo,renderPerson,views,photoTiles,people} from "../../../lib/design-preview/render.js";
import {PersonalTryOn} from "./personal-tryon";
import type {PhotoSet} from "../../../../../../packages/domain/design/calibration";

type ImageSource={id:string;url:string};
type Frame={origin:number[];u:number[];v:number[]};
type Surface={front?:{w:number;h:number};back?:{w:number;h:number}};
type RenderDraft={colour:string;surface:Surface;photos:{front?:{url:string;frame:Frame};back?:{url:string;frame:Frame}};assets:{image:ImageBitmap;x:number;y:number;w:number;h:number;side:string}[]};
function Photo({draft,index,person=false,small=false}:{draft:RenderDraft;index:number;person?:boolean;small?:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    try{if(canvas.current){(person?renderPerson:renderPolo)(canvas.current,draft,index);setError("");}}
    catch{setError("Unable to render this view. Reopen the preview to retry; your draft is retained.");}
    return()=>{const c=canvas.current;c?.getContext("2d")?.clearRect(0,0,c.width,c.height);};
  },[draft,index,person]);
  return error?<p role="alert">{error}</p>:<canvas ref={canvas} width={small?128:512} height={person?(small?256:1024):(small?128:512)} className="design-photo" role="img" aria-label={`${person?people[index].name:views[index].name} · current design · deterministic synthetic mockup`}/>;
}
function frontGarment(draft:RenderDraft,configuration:Configuration){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  renderPolo(canvas,draft,configuration.placements.some(p=>p.side==="Front")||!configuration.placements.length?0:4);
  return new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error("Garment rendering failed.")),"image/png"));
}
export function PhotoPreview({configuration,artworks,colour,photos,surface,person=false,tryOnEnabled=false,revision,compact=false,previewId,validating=false}:{configuration:Configuration;artworks:ImageSource[];colour:string;photos?:PhotoSet;surface?:Surface;person?:boolean;tryOnEnabled?:boolean;revision:number;compact?:boolean;previewId?:string;validating?:boolean}){
  const [images,setImages]=useState<{key:string;values:Map<string,ImageBitmap>}|null>(null),[error,setError]=useState(""),[attempt,setAttempt]=useState(0),[angle,setAngle]=useState(0),[preset,setPreset]=useState(0);
  const [templateMode,setTemplateMode]=useState<boolean|null>(null);
  const sources=JSON.stringify(artworks.map(a=>({id:a.id,url:a.url})));
  const photoKey=JSON.stringify(photos??{}),surfaceKey=JSON.stringify(surface??{});
  const surfaceSet=useMemo(()=>JSON.parse(surfaceKey) as Surface,[surfaceKey]);
  const photoSet=useMemo(()=>{const p=JSON.parse(photoKey) as PhotoSet,one=(x?:PhotoSet["front"])=>x?{url:`/api/catalog/images/${x.asset_id}`,frame:x.frame}:undefined;return {front:one(p.front),back:one(p.back)};},[photoKey]);
  useEffect(()=>{
    let active=true;setTemplateMode(null);
    void loadTemplates(person,photoSet).then(()=>{if(active)setTemplateMode(person);}).catch(()=>{if(active)setError("Template read failed. Retry; your draft is retained.");});
    return()=>{active=false;};
  },[person,attempt,photoSet]);
  useEffect(()=>{
    const controller=new AbortController(),decoded:ImageBitmap[]=[];let active=true;
    const timeout=setTimeout(()=>controller.abort(),30000);
    setError("");setImages(null);
    void (async()=>{
      try{
        const entries=await Promise.all((JSON.parse(sources) as ImageSource[]).map(async a=>{
          const response=await fetch(a.url,{cache:"no-store",signal:controller.signal});
          if(!response.ok)throw new Error("Artwork is unavailable. Sign in again or retry the read.");
          const image=await decodeArtwork(await response.blob());
          if(!active){image.close();throw new Error("Preview cancelled.");}
          decoded.push(image);return [a.id,image] as const;
        }));
        if(active)setImages({key:sources,values:new Map(entries)});
      }catch(e){if(active){for(const image of decoded)image.close();setImages(null);setError(controller.signal.aborted?"Artwork read timed out. Retry; your draft is retained.":e instanceof Error?e.message:"Unable to load templates.");active=false;}}finally{clearTimeout(timeout);}
    })();
    return()=>{active=false;clearTimeout(timeout);controller.abort();for(const image of decoded)image.close();};
  },[sources,attempt]);
  const draft=useMemo<RenderDraft|null>(()=>images?.key===sources?{colour,photos:photoSet,surface:surfaceSet,assets:configuration.placements.map(p=>({image:images.values.get(p.asset_id)!,x:p.x_mm,y:p.y_mm,w:p.width_mm,h:p.height_mm,side:p.side.toLowerCase()}))}:null,[images,sources,colour,configuration,photoSet,surfaceSet]);
  if(error)return <div role="alert"><p>{error}</p><button onClick={()=>setAttempt(n=>n+1)}>Retry preview</button></div>;
  if(validating)return <p role="status">Checking current Published product rules…</p>;
  if(!draft||templateMode!==person)return <p role="status">Loading photographic templates and private artwork…</p>;
  if(draft.assets.some(a=>!a.image))return <p role="alert">Artwork changed. Reopen the preview to load its current image.</p>;
  if(compact)return <Photo draft={draft} index={configuration.placements.some(p=>p.side==="Front")?0:4}/>;
  return <section className="design-panel design-photo-panel" data-preview-id={previewId}><h2>{person?"Try on you · synthetic presets":"Product mockups"}</h2><p>{configuration.color} · {configuration.material} · revision {revision}</p>
    <div className="design-photo-layout"><div className="design-photo-main"><Photo draft={draft} index={person?preset:angle} person={person}/></div>
    <div className="design-photo-choices" aria-label={person?"Synthetic person presets":"Garment angles"}>{person?people.map((p,i)=><button key={p.name} aria-pressed={preset===i} onClick={()=>setPreset(i)}><Photo draft={draft} index={i} person small/>{p.name} · synthetic</button>):views.map((v,i)=>photoTiles[i as 0|4]&&draft.photos[photoTiles[i as 0|4].side as "front"|"back"]?<button key={v.name} aria-pressed={angle===i} onClick={()=>setAngle(i)}><Photo draft={draft} index={i} small/>{photoTiles[i as 0|4].name}</button>:<button key={v.name} disabled title="No calibrated photo for this angle yet">{v.name} · not available yet</button>)}</div></div>
    <p className="design-note">Deterministic 2D photo mockup. Appearance only; not colour, size, fit or manufacturing proof. No AI request.</p>
    {person&&(tryOnEnabled?<PersonalTryOn revision={revision} garment={()=>frontGarment(draft,configuration)}/>:<p role="status">Personal photo try-on is turned off. Synthetic presets above need no photo and send nothing to an AI provider.</p>)}
  </section>;
}
