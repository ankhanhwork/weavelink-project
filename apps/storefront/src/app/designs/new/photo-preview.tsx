"use client";
import {Icon} from "@weavelink/auth/icon";
import {useEffect,useMemo,useRef,useState} from "react";
import type {Configuration} from "../../../../../../packages/domain/design/model";
import {decodeArtwork,printLookUrl,darkGarment,loadTemplates,renderPolo,renderPerson,views,photoTiles,people} from "../../../lib/design-preview/render.js";
import {PersonalTryOn,type TryOnSession} from "./personal-tryon";
import {Info} from "./info";
import {SpinView} from "./spin-view";
import {flatAlignment} from "../../../lib/design-preview/flat-alignment";
import {Spinner} from "./spinner";
import {previewTrimColours,type PhotoSet} from "../../../../../../packages/domain/design/calibration";

type ImageSource={id:string;url:string};
type Frame={origin:number[];u:number[];v:number[]};
type Surface={front?:{w:number;h:number};back?:{w:number;h:number};sleeve?:{w:number;h:number}};
type RenderDraft={colour:string;method?:string|null;material?:string;gradient?:boolean;surface:Surface;trims?:{collar?:string;cuffs?:string};photos:{front?:{url:string;frame:Frame};back?:{url:string;frame:Frame}};assets:{image:ImageBitmap;x:number;y:number;w:number;h:number;side:string;rot?:number}[]};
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
export function PhotoPreview({models,spin,method,configuration,artworks,colour,photos,surface,person=false,tryOnEnabled=false,revision,compact=false,previewId,validating=false,selected,locked,tryOn,onEdit}:{models?:{label:string;asset_id:string;frame:Frame;side?:string}[];spin?:string|null;method?:string|null;configuration:Configuration;artworks:ImageSource[];colour:string;photos?:PhotoSet;surface?:Surface;person?:boolean;tryOnEnabled?:boolean;revision:number;compact?:boolean;previewId?:string;validating?:boolean;selected?:string|null;locked?:string[];tryOn?:TryOnSession;onEdit?:(assetId:string,rect:{x:number;y:number;w:number;h:number},resize:boolean,shift:boolean)=>void}){
  const [images,setImages]=useState<{key:string;values:Map<string,ImageBitmap>}|null>(null),[error,setError]=useState(""),[attempt,setAttempt]=useState(0),[angle,setAngleState]=useState(spin?-1:0),[playing,setPlaying]=useState(false),[turnTo,setTurnTo]=useState<{deg:number}>(),[preset,setPreset]=useState(0);
  // Owner request 2026-12-19: the 360° button turns the shirt on its own until it is pressed again or a fixed view is chosen.
  const setAngle=(a:number)=>{setPlaying(false);setAngleState(a);};
  const [templateMode,setTemplateMode]=useState<boolean|null>(null),[scale,setScale]=useState(1),zoomBox=useRef<HTMLDivElement>(null),pan=useRef<{x:number;y:number;left:number;top:number}|null>(null);
  const sources=JSON.stringify(artworks.map(a=>({id:a.id,url:a.url,method:method??"",gradient:configuration.artwork_gradient===true,colors:configuration.artwork_colors,mm:Math.max(5,Math.round((configuration.placements.find(p=>p.asset_id===a.id)?.width_mm??100)/5)*5)})));
  const photoKey=JSON.stringify(photos??{}),surfaceKey=JSON.stringify(surface??{});
  const surfaceSet=useMemo(()=>JSON.parse(surfaceKey) as Surface,[surfaceKey]);
  const photoSet=useMemo(()=>{const p=JSON.parse(photoKey) as PhotoSet,one=(x?:PhotoSet["front"])=>x?{url:`/api/catalog/images/${x.asset_id}`,frame:x.frame}:undefined;return {front:one(p.front),back:one(p.back)};},[photoKey]);
  const alignment=useMemo(()=>flatAlignment(JSON.parse(photoKey) as PhotoSet),[photoKey]);
  // Try on uses the style's own model photos (owner decision 2026-11-26) instead of recolouring one beige polo photo.
  const modelKey=JSON.stringify(models??null);
  const modelSet=useMemo<Model[]|null>(()=>{const m=JSON.parse(modelKey) as {label:string;asset_id:string;frame:Frame;side?:string}[]|null;return m?m.map(x=>({name:(x.label==="male"?"Man":"Woman")+(x.side==="Back"?" · Back":""),side:x.side??"Front",url:`/api/catalog/images/${x.asset_id}`,frame:x.frame})):null;},[modelKey]);
  useEffect(()=>{
    let active=true;setTemplateMode(null);
    void (person&&modelSet?Promise.all([loadTemplates(false,photoSet),...modelSet.map(m=>loadTemplates(false,{front:m}))]):loadTemplates(person,photoSet)).then(()=>{if(active)setTemplateMode(person);}).catch(()=>{if(active)setError("Template read failed. Retry; your draft is retained.");});
    return()=>{active=false;};
  },[person,attempt,photoSet,modelSet]);
  const shown=useRef<Map<string,ImageBitmap>|null>(null);
  useEffect(()=>()=>{shown.current?.forEach(i=>i.close());shown.current=null;},[]);
  useEffect(()=>{
    const controller=new AbortController(),decoded:ImageBitmap[]=[];let active=true,committed=false;
    const timeout=setTimeout(()=>controller.abort(),30000);
    setError("");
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
        if(active){const old=shown.current,next=new Map(entries);shown.current=next;committed=true;setImages({key:sources,values:next});
          // Older bitmaps are released once the new ones are drawn.
          if(old)setTimeout(()=>old.forEach(i=>{if(![...next.values()].includes(i))i.close();}),1000);}
      }catch(e){if(active){for(const image of decoded)image.close();setImages(null);setError(controller.signal.aborted?"Artwork read timed out. Retry; your draft is retained.":e instanceof Error?e.message:"Unable to load templates.");active=false;}}finally{clearTimeout(timeout);}
    })();
    return()=>{active=false;clearTimeout(timeout);controller.abort();if(!committed)for(const image of decoded)image.close();};
  },[sources,attempt]);
  // Each zoom step starts centred on the print area (about 50% across and 43% down the photo).
  useEffect(()=>{const b=zoomBox.current;if(!b||scale<=1)return;b.scrollLeft=b.scrollWidth*.5-b.clientWidth/2;b.scrollTop=b.scrollHeight*.43-b.clientHeight/2;},[scale]);
  const {collar,cuffs}=configuration.trims??{};
  const trimHex=useMemo(()=>previewTrimColours({collar,cuffs}),[collar,cuffs]);
  const draft=useMemo<RenderDraft|null>(()=>images&&configuration.placements.every(p=>images.values.has(p.asset_id))?{colour,method,material:configuration.material,gradient:configuration.artwork_gradient===true,photos:photoSet,surface:surfaceSet,trims:trimHex,assets:configuration.placements.map(p=>({image:images.values.get(p.asset_id)!,x:p.x_mm,y:p.y_mm,w:p.width_mm,h:p.height_mm,side:p.side.toLowerCase(),rot:p.rotation_deg}))}:null,[images,colour,method,configuration,photoSet,surfaceSet,trimHex]);
  // Dragging redrew every thumbnail on each pointer move (over a second per step): thumbnails follow once the edit pauses.
  const [thumbs,setThumbs]=useState<RenderDraft|null>(null);
  useEffect(()=>{if(!draft)return;const t=setTimeout(()=>setThumbs(draft),thumbs?350:0);return()=>clearTimeout(t);},[draft]); // eslint-disable-line react-hooks/exhaustive-deps
  const tile=thumbs??draft;
  if(error)return <div role="alert"><p>{error}</p><button onClick={()=>setAttempt(n=>n+1)}>Retry preview</button></div>;
  if(validating)return <div className="dt-loading"><Spinner label="Checking current product rules"/></div>;
  if(!draft||!tile||templateMode!==person)return <div className="dt-loading"><Spinner label="Loading mockup photos"/></div>;
  if(draft.assets.some(a=>!a.image))return <p role="alert">Artwork changed. Reopen the preview to load its current image.</p>;
  if(compact)return <Photo draft={draft} index={configuration.placements.some(p=>p.side==="Front")?0:4}/>;
  const main=<div className="design-photo-main"><div className="design-photo-frame"><div ref={zoomBox} className={scale>1&&!person?"design-photo-zoom":undefined} style={scale>1&&!person?{["--zoom" as string]:scale}:undefined}
      onPointerDown={e=>{const b=zoomBox.current;if(scale<=1||!b)return;e.preventDefault();pan.current={x:e.clientX,y:e.clientY,left:b.scrollLeft,top:b.scrollTop};}}
      onPointerMove={e=>{const p=pan.current,b=zoomBox.current;if(p&&b){b.scrollLeft=p.left-(e.clientX-p.x);b.scrollTop=p.top-(e.clientY-p.y);}}}
      onPointerUp={()=>{pan.current=null;}} onPointerLeave={()=>{pan.current=null;}}>{!person&&spin&&angle===-1?<SpinView trims={trimHex} alignment={alignment} turnTo={turnTo} playing={playing} onStop={()=>setPlaying(false)} colour={spin??undefined} assets={draft.assets} surface={draft.surface} material={draft.material} selected={configuration.placements.findIndex(p=>p.asset_id===selected)} locked={configuration.placements.map(p=>!!locked?.includes(p.asset_id))} onEdit={onEdit&&((i,r,resize,shift)=>onEdit(configuration.placements[i].asset_id,r,resize,shift))}/>:person&&modelSet?(modelSet[preset]?<Photo draft={draft} index={0} model={modelSet[preset]}/>:<p className="design-note">Model photos for {configuration.color} are not ready yet. You can still try the design on your own photo below.</p>):<Photo draft={draft} index={person?preset:angle} person={person} big={!person}/>}</div>
    <button type="button" className="dt-icon-btn design-photo-save" aria-label="Download PNG" title="Download PNG of this view" onClick={()=>{const c=zoomBox.current?.querySelector("canvas");if(!c)return;const a=document.createElement("a");a.download=`mockup-${configuration.color}.png`.replace(/\s+/g,"-").toLowerCase();a.href=c.toDataURL("image/png");a.click();}}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg></button></div>
    {!person&&angle!==-1&&<div className="dt-canvas-bottom design-photo-zoom-control"><div className="dt-zoom" aria-label="Zoom"><button type="button" aria-label="Zoom out" onClick={()=>setScale(z=>Math.max(1,z-.25))}><Icon name="minus" /></button><span>{Math.round(scale*100)}%</span><button type="button" aria-label="Zoom in" onClick={()=>setScale(z=>Math.min(4,z+.25))}><Icon name="plus" /></button></div></div>}</div>;
  if(person){
    const modelChoices=(active:boolean,showModel:()=>void)=><section className="design-tryon-models" aria-label="Model photos">
      <h2 className="dt-heading">{modelSet?"Model photos":"Synthetic presets"}<Info align="start">{`${configuration.color} · ${configuration.material}`}<br/>Deterministic 2D photo mockup: appearance only, not colour, size, fit or manufacturing proof. No AI request.</Info></h2>
      <div className="design-photo-choices">{modelSet?modelSet.map((m,i)=><button key={m.name} aria-pressed={active&&preset===i} onClick={()=>{setPreset(i);showModel();}}><Photo draft={tile} index={0} model={m} small/>{m.name}</button>):people.map((p,i)=><button key={p.name} aria-pressed={active&&preset===i} onClick={()=>{setPreset(i);showModel();}}><Photo draft={tile} index={i} person small/>{p.name} · synthetic</button>)}</div>
    </section>;
    return <section className="design-panel design-photo-panel is-person" data-preview-id={previewId} aria-label="Try on">
      {tryOnEnabled&&tryOn?<PersonalTryOn session={tryOn} revision={revision} garment={()=>frontGarment(draft,configuration)} modelPreview={main} modelChoices={modelChoices}/>:<>
        <div className="design-tryon-preview">{main}</div>
        {modelChoices(true,()=>{})}
        <section className="design-tryon-controls"><h3>Try on with your photo</h3><p>Personal photo try-on is turned off.</p></section>
      </>}
    </section>;
  }
  return <section className="design-panel design-photo-panel" data-preview-id={previewId}>
    <h2 className="dt-heading">Product mockups<Info align="start">{`${configuration.color} · ${configuration.material}`}<br/>Deterministic 2D photo mockup: appearance only, not colour, size, fit or manufacturing proof. No AI request.</Info></h2>
    <div className="design-photo-layout">{main}
    <div className="design-photo-choices" aria-label="Garment angles">{spin&&<button className="spin-choice" aria-pressed={angle===-1&&playing} title={playing?"Stop turning":"Turn the shirt automatically"} onClick={()=>{const on=!(angle===-1&&playing);setAngleState(-1);setPlaying(on);}}><span className="spin-tile" aria-hidden="true">{playing?"❚❚":"360°"}</span>{playing?"Stop 360° spin":"Play 360° spin"}</button>}{views.map((v,i)=>photoTiles[i as 0|4]&&draft.photos[photoTiles[i as 0|4].side as "front"|"back"]?<button key={v.name} aria-pressed={angle===i} onClick={()=>setAngle(i)}><Photo draft={tile} index={i} small/>{photoTiles[i as 0|4].name}</button>:null)}{spin&&([[0,"Front · Shaped"],[180,"Back · Shaped"],[90,"Right side · Shaped"],[270,"Left side · Shaped"]] as const).map(([deg,name])=><button key={name} title={`Turn the 360° view to ${deg}°`} onClick={()=>{setAngle(-1);setTurnTo({deg});}}><SpinView trims={trimHex} alignment={alignment} fixed={deg} thumb colour={spin??undefined} assets={tile.assets} surface={tile.surface} material={tile.material}/>{name}</button>)}</div></div>
  </section>;
}
