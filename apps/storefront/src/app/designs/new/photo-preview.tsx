"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import type {Configuration} from "../../../../../../packages/domain/design/model";
import {decodeArtwork,printLookUrl,darkGarment,loadTemplates,renderPolo,renderPerson,views,photoTiles,people} from "../../../lib/design-preview/render.js";
import {PersonalTryOn} from "./personal-tryon";
import {SpinView} from "./spin-view";
import type {PhotoSet} from "../../../../../../packages/domain/design/calibration";

type ImageSource={id:string;url:string};
type Frame={origin:number[];u:number[];v:number[]};
type Surface={front?:{w:number;h:number};back?:{w:number;h:number}};
type RenderDraft={colour:string;method?:string|null;material?:string;gradient?:boolean;surface:Surface;photos:{front?:{url:string;frame:Frame};back?:{url:string;frame:Frame}};assets:{image:ImageBitmap;x:number;y:number;w:number;h:number;side:string}[]};
type Model={name:string;url:string;frame:Frame;side:string};
function Photo({draft,index,person=false,small=false,big=false,model}:{draft:RenderDraft;index:number;person?:boolean;small?:boolean;big?:boolean;model?:Model}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    try{if(canvas.current){if(model)renderPolo(canvas.current,{...draft,photos:model.side==="Back"?{back:model}:{front:model}},model.side==="Back"?4:0);else (person?renderPerson:renderPolo)(canvas.current,draft,index);setError("");}}
    catch{setError("Unable to render this view. Reopen the preview to retry; your draft is retained.");}
    return()=>{const c=canvas.current;c?.getContext("2d")?.clearRect(0,0,c.width,c.height);};
  },[draft,index,person,big,model]);
  if(model&&!error)return <canvas ref={canvas} width={small?120:600} height={small?160:800} className="design-photo" role="img" aria-label={`${model.name} model wearing the current design`}/>;
  return error?<p role="alert">{error}</p>:<canvas ref={canvas} width={small?128:big?1200:512} height={person?(small?256:1024):(small?128:big?1200:512)} className="design-photo" role="img" aria-label={`${person?people[index].name:views[index].name} · current design · deterministic synthetic mockup`}/>;
}
function frontGarment(draft:RenderDraft,configuration:Configuration){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  renderPolo(canvas,draft,configuration.placements.some(p=>p.side==="Front")||!configuration.placements.length?0:4);
  return new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error("Garment rendering failed.")),"image/png"));
}
export function PhotoPreview({models,spin,method,configuration,artworks,colour,photos,surface,person=false,tryOnEnabled=false,revision,compact=false,previewId,validating=false,selected,onEdit}:{models?:{label:string;asset_id:string;frame:Frame;side?:string}[];spin?:string|null;method?:string|null;configuration:Configuration;artworks:ImageSource[];colour:string;photos?:PhotoSet;surface?:Surface;person?:boolean;tryOnEnabled?:boolean;revision:number;compact?:boolean;previewId?:string;validating?:boolean;selected?:string|null;onEdit?:(assetId:string,rect:{x:number;y:number;w:number;h:number},resize:boolean,shift:boolean)=>void}){
  const [images,setImages]=useState<{key:string;values:Map<string,ImageBitmap>}|null>(null),[error,setError]=useState(""),[attempt,setAttempt]=useState(0),[angle,setAngle]=useState(spin?-1:0),[preset,setPreset]=useState(0);
  const [templateMode,setTemplateMode]=useState<boolean|null>(null),[scale,setScale]=useState(1),zoomBox=useRef<HTMLDivElement>(null),pan=useRef<{x:number;y:number;left:number;top:number}|null>(null);
  const sources=JSON.stringify(artworks.map(a=>({id:a.id,url:a.url,method:method??"",gradient:configuration.artwork_gradient===true,colors:configuration.artwork_colors,mm:Math.max(5,Math.round((configuration.placements.find(p=>p.asset_id===a.id)?.width_mm??100)/5)*5)})));
  const photoKey=JSON.stringify(photos??{}),surfaceKey=JSON.stringify(surface??{});
  const surfaceSet=useMemo(()=>JSON.parse(surfaceKey) as Surface,[surfaceKey]);
  const photoSet=useMemo(()=>{const p=JSON.parse(photoKey) as PhotoSet,one=(x?:PhotoSet["front"])=>x?{url:`/api/catalog/images/${x.asset_id}`,frame:x.frame}:undefined;return {front:one(p.front),back:one(p.back)};},[photoKey]);
  // Try on uses the style's own model photos (owner decision 2026-11-26) instead of recolouring one beige polo photo.
  const modelKey=JSON.stringify(models??null);
  const modelSet=useMemo<Model[]|null>(()=>{const m=JSON.parse(modelKey) as {label:string;asset_id:string;frame:Frame;side?:string}[]|null;return m?m.map(x=>({name:(x.label==="male"?"Man":"Woman")+(x.side==="Back"?" · Back":""),side:x.side??"Front",url:`/api/catalog/images/${x.asset_id}`,frame:x.frame})):null;},[modelKey]);
  useEffect(()=>{
    let active=true;setTemplateMode(null);
    void (person&&modelSet?Promise.all([loadTemplates(false,photoSet),...modelSet.map(m=>loadTemplates(false,{front:m}))]):loadTemplates(person,photoSet)).then(()=>{if(active)setTemplateMode(person);}).catch(()=>{if(active)setError("Template read failed. Retry; your draft is retained.");});
    return()=>{active=false;};
  },[person,attempt,photoSet,modelSet]);
  useEffect(()=>{
    const controller=new AbortController(),decoded:ImageBitmap[]=[];let active=true;
    const timeout=setTimeout(()=>controller.abort(),30000);
    setError("");setImages(null);
    void (async()=>{
      try{
        const entries=await Promise.all((JSON.parse(sources) as (ImageSource&{method:string;gradient:boolean;mm:number;colors?:number})[]).map(async a=>{
          const look=a.method?await printLookUrl(a.url,a.method,a.gradient,a.mm,a.colors,darkGarment(colour)):a.url;
          const response=await fetch(look,{cache:"no-store",signal:controller.signal});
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
  // Each zoom step starts centred on the print area (about 50% across and 43% down the photo).
  useEffect(()=>{const b=zoomBox.current;if(!b||scale<=1)return;b.scrollLeft=b.scrollWidth*.5-b.clientWidth/2;b.scrollTop=b.scrollHeight*.43-b.clientHeight/2;},[scale]);
  const draft=useMemo<RenderDraft|null>(()=>images?.key===sources?{colour,method,material:configuration.material,gradient:configuration.artwork_gradient===true,photos:photoSet,surface:surfaceSet,assets:configuration.placements.map(p=>({image:images.values.get(p.asset_id)!,x:p.x_mm,y:p.y_mm,w:p.width_mm,h:p.height_mm,side:p.side.toLowerCase()}))}:null,[images,sources,colour,method,configuration,photoSet,surfaceSet]);
  if(error)return <div role="alert"><p>{error}</p><button onClick={()=>setAttempt(n=>n+1)}>Retry preview</button></div>;
  if(validating)return <p role="status">Checking current Published product rules…</p>;
  if(!draft||templateMode!==person)return <p role="status">Loading photographic templates and private artwork…</p>;
  if(draft.assets.some(a=>!a.image))return <p role="alert">Artwork changed. Reopen the preview to load its current image.</p>;
  if(compact)return <Photo draft={draft} index={configuration.placements.some(p=>p.side==="Front")?0:4}/>;
  return <section className="design-panel design-photo-panel" data-preview-id={previewId}><h2>{person?(modelSet?"Try on · model photos":"Try on you · synthetic presets"):"Product mockups"}</h2><p>{configuration.color} · {configuration.material} · revision {revision}</p>
    <div className="design-photo-layout"><div className="design-photo-main"><div ref={zoomBox} className={scale>1&&!person?"design-photo-zoom":undefined} style={scale>1&&!person?{["--zoom" as string]:scale}:undefined}
      onPointerDown={e=>{const b=zoomBox.current;if(scale<=1||!b)return;e.preventDefault();pan.current={x:e.clientX,y:e.clientY,left:b.scrollLeft,top:b.scrollTop};}}
      onPointerMove={e=>{const p=pan.current,b=zoomBox.current;if(p&&b){b.scrollLeft=p.left-(e.clientX-p.x);b.scrollTop=p.top-(e.clientY-p.y);}}}
      onPointerUp={()=>{pan.current=null;}} onPointerLeave={()=>{pan.current=null;}}>{!person&&spin&&angle===-1?<SpinView colour={spin??undefined} assets={draft.assets} surface={draft.surface} material={draft.material} selected={configuration.placements.findIndex(p=>p.asset_id===selected)} onEdit={onEdit&&((i,r,resize,shift)=>onEdit(configuration.placements[i].asset_id,r,resize,shift))}/>:!person&&spin&&angle>=1000?<SpinView fixed={angle-1000} colour={spin??undefined} assets={draft.assets} surface={draft.surface} material={draft.material}/>:person&&modelSet?(modelSet[preset]?<Photo draft={draft} index={0} model={modelSet[preset]}/>:<p className="design-note">Model photos for {configuration.color} are not ready yet. You can still try the design on your own photo below.</p>):<Photo draft={draft} index={person?preset:angle} person={person} big={!person}/>}</div>
    <button type="button" className="design-photo-save" onClick={()=>{const c=zoomBox.current?.querySelector("canvas");if(!c)return;const a=document.createElement("a");a.download=`mockup-${configuration.color}.png`.replace(/\s+/g,"-").toLowerCase();a.href=c.toDataURL("image/png");a.click();}}>Download PNG</button>
    {!person&&angle!==-1&&angle<1000&&<div className="dt-canvas-bottom design-photo-zoom-control"><div className="dt-zoom" aria-label="Zoom"><button type="button" aria-label="Zoom out" onClick={()=>setScale(z=>Math.max(1,z-.25))}>−</button><span>{Math.round(scale*100)}%</span><button type="button" aria-label="Zoom in" onClick={()=>setScale(z=>Math.min(4,z+.25))}>+</button></div><p className="design-note">{scale>1?"Drag the photo to move around.":""}</p></div>}</div>
    <div className="design-photo-choices" aria-label={person?"Synthetic person presets":"Garment angles"}>{!person&&spin&&<button className="spin-choice" aria-pressed={angle===-1} onClick={()=>setAngle(-1)}><span className="spin-tile" aria-hidden="true">360°</span>Spin view</button>}{person&&modelSet?modelSet.map((m,i)=><button key={m.name} aria-pressed={preset===i} onClick={()=>setPreset(i)}><Photo draft={draft} index={0} model={m} small/>{m.name}</button>):person?people.map((p,i)=><button key={p.name} aria-pressed={preset===i} onClick={()=>setPreset(i)}><Photo draft={draft} index={i} person small/>{p.name} · synthetic</button>):views.map((v,i)=>photoTiles[i as 0|4]&&draft.photos[photoTiles[i as 0|4].side as "front"|"back"]?<button key={v.name} aria-pressed={angle===i} onClick={()=>setAngle(i)}><Photo draft={draft} index={i} small/>{photoTiles[i as 0|4].name}</button>:null)}{!person&&spin&&([[0,"Front · Shaped"],[180,"Back · Shaped"],[90,"Left · Shaped"],[270,"Right · Shaped"]] as const).map(([deg,name])=><button key={name} aria-pressed={angle===1000+deg} onClick={()=>setAngle(1000+deg)}><SpinView fixed={deg} thumb colour={spin??undefined} assets={draft.assets} surface={draft.surface} material={draft.material}/>{name}</button>)}</div></div>
    <p className="design-note">Deterministic 2D photo mockup. Appearance only; not colour, size, fit or manufacturing proof. No AI request.</p>
    {person&&(tryOnEnabled?<PersonalTryOn revision={revision} garment={()=>frontGarment(draft,configuration)}/>:<p role="status">Personal photo try-on is turned off. Synthetic presets above need no photo and send nothing to an AI provider.</p>)}
  </section>;
}
