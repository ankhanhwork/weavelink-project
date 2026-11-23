"use client";
import {useEffect,useRef,useState} from "react";
import type {PointerEvent} from "react";
import {configuration,shortcut,validateConfiguration} from "../../../../../../packages/domain/design/model";
import type {Configuration,Placement,Rules,Side} from "../../../../../../packages/domain/design/model";
import {artworkMime} from "../../../../../../packages/domain/design/image-type";
import {calibratedRules,previewSupport} from "../../../../../../packages/domain/design/calibration";
import {printMethodLabel,printProblem,type PrintRule} from "../../../../../../packages/domain/catalog/print-rules";
import {loadTemplates,editorBackground} from "../../../lib/design-preview/render.js";
import {PhotoPreview} from "./photo-preview";
import {BackgroundDialog} from "./background-dialog";
import {DesignJourney,currentDesignJourney} from './journey';

type Artwork={id:string;url:string;file?:Blob;mime:string;name:string;original?:{url:string;file?:Blob;mime:string;uploaded?:string;ticket?:string};uploaded?:string;ticket?:string};
type Saved={design_id:string;design_version_id:string;version:number;product_version_id:string};
type Version={version:number;created_at:string;product_version_id:string};
async function api(url:string,init?:RequestInit){
  const response=await fetch(url,{...init,cache:"no-store"});
  const body=await response.json();
  if(!response.ok)throw new Error(`${body.error?.code??response.status}: ${body.error?.message??"Request failed"}${body.error?.field_errors?Object.entries(body.error.field_errors).map(([k,v])=>` · ${k}: ${v}`).join(""):""}${body.error?.request_id?` · ${body.error.request_id}`:""}`);
  return body;
}
export function DesignWorkspace({materialVariants=[],productId,designId,back,initialMode="design",linkedArtwork,trackingEnabled=false,tryOnEnabled=false}:{materialVariants?:{material:string;product_id:string;base_unit_price_vnd:number}[];productId:string;designId?:string;back:string;initialMode?:"design"|"mockups"|"try-on";linkedArtwork?:string;trackingEnabled?:boolean;tryOnEnabled?:boolean}){
  const [optionNotice,setOptionNotice]=useState("");
  const [rules,setRules]=useState<Rules|null>(null),[draft,setDraft]=useState<Configuration>({color:"",material:"",print_method:"",placements:[]});
  const [artworks,setArtworks]=useState<Artwork[]>([]),[selected,setSelected]=useState<string|null>(null),[side,setSide]=useState<Side>("Front");
  const [zoom,setZoom]=useState(100),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
  const [saved,setSaved]=useState<Saved|null>(null),[versions,setVersions]=useState<Version[]>([]),[needsReview,setNeedsReview]=useState(false);
  const key=useRef<{payload:string;key:string}|null>(null),urls=useRef(new Set<string>()),canvas=useRef<SVGSVGElement>(null);
  const draftDirty=useRef(false);
  const drag=useRef<{id:string;x:number;y:number;p:Placement;resize:boolean}|null>(null);
  const [view,setView]=useState<"design"|"mockups"|"try-on">(initialMode);
  const [removing,setRemoving]=useState(false);
  const pendingRemoval=useRef(linkedArtwork);
  const [revision,setRevision]=useState(0);
  const [preview,setPreview]=useState<{id:string;key:string;mode:string}|null>(null),[previewError,setPreviewError]=useState(""),[previewAttempt,setPreviewAttempt]=useState(0);
  const previewKey=JSON.stringify([draft,rules?.product_version_id,revision]);
  const [background,setBackground]=useState<{url:string;x:number;y:number;width:number;height:number}|null>(null);
  const [templateError,setTemplateError]=useState("");
  const support=rules?previewSupport(productId,rules.product_version_id,draft):{reason:"Loading product rules."};
  const previewReason=needsReview?"Review current product rules before previewing.":!rules||!calibratedRules(rules)?"This product version has no matching calibrated surface.":support.reason;
  useEffect(()=>{
    let active=true;setBackground(null);setTemplateError("");
    if(!previewReason&&support.colour)void loadTemplates().then(()=>{if(active)setBackground(editorBackground(side,support.colour));}).catch(()=>{if(active)setTemplateError("Template read failed. Reload product rules to retry; the physical draft is retained.");});
    return()=>{active=false;};
  },[previewReason,support.colour,side,rules]);
  function switchMode(mode:"design"|"mockups"|"try-on"){
    setView(mode);const url=new URL(window.location.href);
    if(mode==="design")url.searchParams.delete("mode");else url.searchParams.set("mode",mode);
    window.history.replaceState(window.history.state,"",url);
  }
  function closeRemoval(){
    setRemoving(false);
    const url=new URL(window.location.href);
    if(!url.searchParams.has("dialog"))return;
    url.searchParams.delete("dialog");
    url.searchParams.delete("asset_id");
    window.history.replaceState(window.history.state,"",url);
  }
  useEffect(()=>{
    if(view==="design"||!rules||needsReview)return;
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);let active=true;
    setPreview(current=>current?.key===previewKey?current:null);setPreviewError("");
    void api(`/api/designs/workspace?product_id=${productId}`,{signal:controller.signal}).then(data=>{
      if(!active)return;
      if(data.rules.product_version_id!==rules.product_version_id){setNeedsReview(true);throw new Error("STALE_PRODUCT: Product rules changed. Reload rules for review before previewing.");}
      validateConfiguration(draft,data.rules);
      setPreview({id:crypto.randomUUID(),key:previewKey,mode:view});
    }).catch(e=>{if(active)setPreviewError(controller.signal.aborted?"Preview validation timed out. Retry; your draft is retained.":e instanceof Error?e.message:"Preview validation failed.");}).finally(()=>clearTimeout(timeout));
    return()=>{active=false;clearTimeout(timeout);controller.abort();};
  },[view,previewKey,previewAttempt,rules,needsReview,productId]);
  function markDirty(value:boolean){draftDirty.current=value;setDirty(value);}
  function change(next:Configuration){setDraft(next);markDirty(true);setRevision(n=>n+1);setMessage("");key.current=null;}
  async function load(version?:number){
    setBusy(true);setError("");
    try{
      const model=await api(`/api/designs/workspace?product_id=${productId}`);setRules(model.rules);
      if(designId){
        const data=await api(`/api/designs/${designId}${version?`?version=${version}`:""}`),d=data.design;
        if(d.product_id!==productId)throw new Error("The saved design belongs to a different product.");
        const config=configuration(d.configuration);
        setDraft(config);setSaved({design_id:designId,design_version_id:d.design_version_id,version:d.current_version,product_version_id:d.product_version_id});setVersions(data.versions);
        setArtworks(config.placements.map(p=>({id:p.asset_id,url:`/api/designs/images/${p.asset_id}`,mime:"image/png",name:"Saved artwork",uploaded:p.asset_id,
          ...(p.original_asset_id?{original:{url:`/api/designs/images/${p.original_asset_id}`,mime:"image/png",uploaded:p.original_asset_id}}:{})})));
        const target=pendingRemoval.current;
        pendingRemoval.current=undefined;
        const linked=target?config.placements.find(p=>p.asset_id===target):undefined;
        const first=linked??config.placements[0];
        setSelected(first?.asset_id??null);setSide(first?.side??model.rules.areas[0]?.side??"Front");
        if(linked)setRemoving(true);
        else if(target){
          closeRemoval();
          setError("NOT_FOUND: Artwork not found in this design.");
        }
        setNeedsReview(d.product_version_id!==model.rules.product_version_id);markDirty(!!version&&version!==d.current_version);
      }else{{const r:Rules=model.rules,material=r.materials[0]??"",color=r.material_colors?.[material]?.[0]??r.colors[0]??"";
        // Preselect the first print method that passes the fabric rules, so a new draft never opens in an error state.
        const method=r.methods.find(m=>!m.code||!printProblem(m as typeof m&PrintRule,r.fabrics?.find(f=>f.label===material),r.light_colors?.includes(color),r.overrides))??r.methods[0];
        setDraft({color,material,print_method:method?.id??"",placements:[]});}setSide(model.rules.areas[0]?.side??"Front");}
    }catch(e){setError(e instanceof Error?e.message:"Unable to load workspace.");}finally{setBusy(false);}
  }
  useEffect(()=>{void load();return()=>{for(const url of urls.current)URL.revokeObjectURL(url);urls.current.clear();};},[productId,designId]); // The route owns this in-memory draft.
  useEffect(()=>{const warn=(e:BeforeUnloadEvent)=>{if(draftDirty.current){e.preventDefault();e.returnValue="";}};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[]);
  const placement=draft.placements.find(p=>p.asset_id===selected),artwork=artworks.find(a=>a.id===selected);
  // The largest supported area is only the editing surface; checkout checks each chosen size.
  const area=rules?.areas.filter(a=>a.side===side).sort((a,b)=>b.width_mm*b.height_mm-a.width_mm*a.height_mm)[0];
  // Keyboard placement: arrows move the selected artwork 1 mm (Shift: 10 mm) and never past the print area.
  function nudge(e:{key:string;shiftKey:boolean;preventDefault():void}){
    if(!placement||!area||busy)return;const d=e.shiftKey?10:1;
    const move:Record<string,[number,number]>={ArrowLeft:[-d,0],ArrowRight:[d,0],ArrowUp:[0,-d],ArrowDown:[0,d]};const m=move[e.key];if(!m)return;e.preventDefault();
    replace({...placement,x_mm:Math.min(Math.max(placement.x_mm+m[0],0),Math.max(0,area.width_mm-placement.width_mm)),y_mm:Math.min(Math.max(placement.y_mm+m[1],0),Math.max(0,area.height_mm-placement.height_mm))});
  }
  let invalid="";if(rules)try{validateConfiguration(draft,rules);}catch(e){invalid=e instanceof Error?e.message:"Invalid draft";}
  function replace(p:Placement){change({...draft,placements:draft.placements.map(x=>x.asset_id===p.asset_id?p:x)});}
  function remember(blob:Blob){const url=URL.createObjectURL(blob);urls.current.add(url);return url;}
  function release(url:string){if(urls.current.delete(url))URL.revokeObjectURL(url);}
  async function addFiles(files:FileList|null){
    if(!files)return;setError("");setBusy(true);
    const added:Artwork[]=[],placements:Placement[]=[];
    try{
      if(artworks.length+files.length>5)throw new Error("Choose at most five artworks.");
      if(!area)throw new Error("No printable area is configured for this side.");
      for(const file of Array.from(files)){
        if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>10485760||!file.size)throw new Error("Use PNG/JPEG/WebP up to 10 MiB each.");
        if(artworkMime(new Uint8Array(await file.slice(0,12).arrayBuffer()))!==file.type)throw new Error("Artwork bytes do not match its declared file type.");
        const image=await createImageBitmap(file);
        if(image.width*image.height>16000000){image.close();throw new Error("Artwork must be at most 16 million pixels.");}
        const width=Math.min(70,area.width_mm,area.height_mm*image.width/image.height),height=width*image.height/image.width;
        const id=crypto.randomUUID(),url=remember(file);image.close();added.push({id,url,file,mime:file.type,name:file.name});
        placements.push({asset_id:id,side,x_mm:0,y_mm:0,width_mm:width,height_mm:height,processing_method:"Original"});
      }
      setArtworks([...artworks,...added]);change({...draft,placements:[...draft.placements,...placements]});setSelected(added[0]?.id??selected);
    }catch(e){for(const a of added){URL.revokeObjectURL(a.url);urls.current.delete(a.url);}setError(e instanceof Error?e.message:"Unable to decode artwork.");}finally{setBusy(false);}
  }
  function pointerStart(e:PointerEvent<SVGElement>,p:Placement,resize=false){
    if(busy)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);setSelected(p.asset_id);drag.current={id:p.asset_id,x:e.clientX,y:e.clientY,p,resize};
  }
  function pointerMove(e:PointerEvent<SVGSVGElement>){
    const d=drag.current,rect=canvas.current?.getBoundingClientRect();if(!d||!rect||!area)return;
    const dx=(e.clientX-d.x)*(background?.width??area.width_mm)/rect.width,dy=(e.clientY-d.y)*(background?.height??area.height_mm)/rect.height;
    const p=d.resize?{...d.p,width_mm:Math.max(.1,Math.min(area.width_mm-d.p.x_mm,d.p.width_mm+dx)),height_mm:Math.max(.1,Math.min(area.height_mm-d.p.y_mm,d.p.height_mm+dy))}:{...d.p,x_mm:Math.max(0,Math.min(area.width_mm-d.p.width_mm,d.p.x_mm+dx)),y_mm:Math.max(0,Math.min(area.height_mm-d.p.height_mm,d.p.y_mm+dy))};
    replace(p);
  }
  async function save(continueOrder=false){
    if(!rules||busy||invalid||needsReview)return;setBusy(true);setError("");
    try{
      let stagedArtworks=artworks;
      async function stage(files:{file?:Blob;mime:string}[]):Promise<{uploaded:string;ticket:string}[]>{
        if(!files.length)return [];
        if(files.some(f=>!f.file))throw new Error("Original artwork is unavailable. Reopen the saved version or choose the image again.");
        const started=await api("/api/designs/images",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"start",files:files.map(a=>({mime:a.mime,size:a.file!.size}))})});
        for(let i=0;i<files.length;i++){
          const response=await fetch(started.uploads[i].url,{method:"PUT",headers:{"Content-Type":files[i].mime},body:files[i].file,redirect:"error"});
          if(!response.ok)throw new Error("Artwork upload failed. Your draft is retained.");
        }
        return started.uploads.map((u:{id:string;ticket:string})=>({uploaded:u.id,ticket:u.ticket}));
      }
      const originals=artworks.filter(a=>a.original&&!a.original.uploaded);
      if(originals.length){
        const staged=await stage(originals.map(a=>a.original!));
        stagedArtworks=stagedArtworks.map(a=>{const i=originals.findIndex(o=>o.id===a.id);return i<0?a:{...a,original:{...a.original!,...staged[i]}};});
        setArtworks(stagedArtworks);
      }
      const pending=stagedArtworks.filter(a=>!a.uploaded);
      if(pending.length){
        const staged=await stage(pending);
        stagedArtworks=stagedArtworks.map(a=>{const i=pending.findIndex(p=>p.id===a.id);return i<0?a:{...a,...staged[i]};});
        setArtworks(stagedArtworks);
      }
      const config={...draft,placements:draft.placements.map(({original_asset_id,...p})=>{
        const a=stagedArtworks.find(a=>a.id===p.asset_id);
        return {...p,asset_id:a?.uploaded??p.asset_id,...(p.processing_method!=="Original"?{original_asset_id:a?.original?.uploaded??original_asset_id}:{})};
      })};
      const body={product_id:productId,product_version_id:rules.product_version_id,...(saved?{design_id:saved.design_id}:{}),expected_version:saved?.version??0,configuration:config,upload_tickets:stagedArtworks.flatMap(a=>[a.ticket,a.original?.ticket].filter((t):t is string=>!!t))};
      const payload=JSON.stringify(body);
      if(!key.current||key.current.payload!==payload)key.current={payload,key:crypto.randomUUID()};
      const journey=trackingEnabled?currentDesignJourney(productId):null;
      const result=await api("/api/designs",{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":key.current.key,...(journey?{'X-WeaveLink-Journey':journey}:{})},body:payload});
      setSaved(result);markDirty(false);setMessage(`Saved immutable version ${result.version}.`);
      // A full navigation disposes session-only review buffers after a successful save.
      window.location.assign(continueOrder?`/orders/new?design_id=${result.design_id}${journey?`&journey_id=${encodeURIComponent(journey)}`:""}`:"/designs?tab=saved");
    }catch(e){
      const message=e instanceof Error?e.message:"Unable to save. Your draft is retained.";setError(message);
      if(message.startsWith("STALE_PRODUCT:"))setNeedsReview(true);
      if(message.startsWith("INVALID_UPLOAD:")){
        setArtworks(current=>current.map(a=>({...a,...(a.file?{uploaded:undefined,ticket:undefined}:{}),...(a.original?.file?{original:{...a.original,uploaded:undefined,ticket:undefined}}:{})})));key.current=null;
      }
    }finally{setBusy(false);}
  }
  async function reloadRules(){setBusy(true);try{const data=await api(`/api/designs/workspace?product_id=${productId}`);setRules(data.rules);setNeedsReview(false);markDirty(true);setMessage("Rules reloaded. Review options and placement before saving.");key.current=null;}catch(e){setError(e instanceof Error?e.message:"Rules unavailable.");}finally{setBusy(false);}}
  return <main className="design-page">
    {trackingEnabled&&rules&&!busy&&!error&&!needsReview&&<DesignJourney productId={productId} designId={designId}/>}
    <nav className="catalog-breadcrumb" aria-label="Breadcrumb"><a href={back}>Back to product / results</a><span>/</span><a href="/designs">My designs</a><span>/ Design tool</span></nav>
    <div className="design-heading"><div><p className="detail-kicker">YOUR GARMENT · YOUR ARTWORK</p><h1>Product Design Tool</h1><p>{rules?.name??"Loading product rules…"}</p></div><p aria-live="polite">{dirty?`● Unsaved changes · revision ${revision}`:saved?`Saved · version ${saved.version}`:"New draft"}</p></div>
    {error&&<div role="alert" className="design-alert"><p>{error}</p>{!rules&&<button onClick={()=>void load()} disabled={busy}>Retry workspace</button>}<a href={`/login?return_to=${encodeURIComponent(`/designs/new?product_id=${productId}${designId?`&design_id=${designId}`:""}`)}`}>Sign in again</a></div>}
    {error.startsWith("STALE_DESIGN:")&&designId&&<button disabled={busy} onClick={()=>{if(window.confirm("Discard unsaved changes and reopen the latest saved version?"))void load();}}>Reopen latest saved version</button>}
    <p role="status" aria-live="polite">{busy?"Working…":message}</p>
    {rules&&<>
      <nav className="design-modes" aria-label="Design modes">{([["design","1. Design"],["mockups","2. Mockups"],["try-on","3. Try on you"]] as const).map(([mode,label])=><button key={mode} aria-pressed={view===mode} onClick={()=>switchMode(mode)}>{label}</button>)}</nav>
      {needsReview&&<div className="design-alert">This version uses older product rules. Your saved content is intact. <button disabled={busy} onClick={()=>void reloadRules()}>Reload current rules for review</button></div>}
      {view!=="design"?<>{previewReason||invalid?<section className="design-panel"><h2>Preview unavailable</h2><p role="status">{previewReason||invalid}</p><p>The draft is retained. Return to design to review its options.</p></section>:previewError?<section className="design-panel" role="alert"><p>{previewError}</p><button onClick={()=>setPreviewAttempt(n=>n+1)}>Retry preview validation</button></section>:preview?.key===previewKey?<PhotoPreview configuration={draft} artworks={artworks} colour={support.colour!} person={view==="try-on"} tryOnEnabled={tryOnEnabled} revision={revision} previewId={preview.id} validating={preview.mode!==view}/>:<p role="status">Checking current Published product rules…</p>}<button onClick={()=>switchMode("design")}>Back to design</button></>:
      <div className="design-columns">
        <section className="design-panel"><h2>Product options</h2><fieldset disabled={busy}>
          {/* MFG-04 5.6.3–5.6.4 / S20: fabric first, then its colours, then the print methods that pass the four conditions. */}
          <label>Fabric / material<select value={draft.material} onChange={e=>{const value=e.target.value,other=!rules.materials.includes(value)?materialVariants.find(v=>v.material===value):undefined;if(other){/* Another material of this style is a different Published product: open Customize for it. */if(dirty&&!window.confirm('Switching material opens a different product and discards unsaved changes. Continue?'))return;window.location.assign(`/designs/new?${new URLSearchParams({product_id:other.product_id,return_to:back})}`);return;}
            const offered=rules.material_colors?.[value];const keep=!offered?.length||offered.includes(draft.color);setOptionNotice(keep?"":`${draft.color} is not offered on ${value}; choose another colour.`);change({...draft,material:value,color:keep?draft.color:""});}}><option value="">Choose fabric / material</option>{[...rules.materials,...materialVariants.map(v=>v.material).filter(m=>!rules.materials.includes(m))].map(o=><option key={o} value={o}>{o}</option>)}</select></label>
          <label>Colour<select value={draft.color} onChange={e=>{setOptionNotice("");change({...draft,color:e.target.value});}}><option value="">Choose colour</option>{(rules.material_colors?.[draft.material]?.length?rules.material_colors[draft.material]:rules.colors).map(o=><option key={o} value={o}>{o}</option>)}</select></label>
          {optionNotice&&<p className="design-note" role="status">{optionNotice}</p>}
          <label>Logo colours<input type="number" min={1} max={99} value={draft.artwork_colors??""} placeholder="e.g. 3" onChange={e=>{const n=e.target.valueAsNumber;const rest={...draft};delete rest.artwork_colors;change(Number.isInteger(n)&&n>=1&&n<=99?{...rest,artwork_colors:n}:rest);}}/></label>
          <label className="design-check"><input type="checkbox" checked={draft.artwork_gradient===true} onChange={e=>{const rest={...draft};delete rest.artwork_gradient;change(e.target.checked?{...rest,artwork_gradient:true}:rest);}}/>Logo has gradients</label>
          <label>Print method<select value={draft.print_method} onChange={e=>change({...draft,print_method:e.target.value})}><option value="">Choose print method</option>{rules.methods.map(m=>{const problem=m.code?printProblem(m as typeof m&PrintRule,rules.fabrics?.find(f=>f.label===draft.material),rules.light_colors?.includes(draft.color),rules.overrides,{colors:draft.artwork_colors,gradient:draft.artwork_gradient}):null;return <option key={m.id} value={m.id} disabled={!!problem}>{printMethodLabel({code:m.code??null,name:m.name})}{problem?` — ${problem}`:""}</option>;})}</select></label>
          <p className="design-note">Sizes and quantities are chosen on the order page. A design stores no size.</p>
          <button type="button" onClick={()=>void reloadRules()}>Reload product rules</button>
          {versions.length>0&&<label>Restore saved content<select value="" onChange={e=>{if(e.target.value&&(!dirty||window.confirm("Discard unsaved changes and load this version?")))void load(Number(e.target.value));}}><option value="">Choose a version</option>{versions.map(v=><option key={v.version} value={v.version}>Version {v.version} · {new Date(v.created_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</option>)}</select></label>}
        </fieldset></section>
        <section className="design-canvas-panel" aria-label="Physical artwork workspace">
          <div className="design-tools">{(["Front","Back"] as const).map(s=><button key={s} disabled={!rules.areas.some(a=>a.side===s)||busy} aria-pressed={side===s} onClick={()=>{setSide(s);setSelected(draft.placements.find(p=>p.side===s)?.asset_id??null);}}>{s}</button>)}<label>Zoom<select value={zoom} onChange={e=>setZoom(Number(e.target.value))}>{[50,75,100,125,150,200].map(n=><option key={n} value={n}>{n}%</option>)}</select></label></div>
          {area?<><p>Editing surface {area.width_mm} × {area.height_mm} mm · {side}</p><div className="design-canvas-scroll" role="region" aria-label="Scrollable physical print area" tabIndex={0} onKeyDown={nudge}><svg ref={canvas} className="design-physical-canvas" viewBox={background?`${background.x} ${background.y} ${background.width} ${background.height}`:`0 0 ${area.width_mm} ${area.height_mm}`} style={{width:`${zoom}%`,aspectRatio:background?`${background.width}/${background.height}`:`${area.width_mm}/${area.height_mm}`}} onPointerMove={pointerMove} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} role="img" aria-label={`${side} print area, ${area.width_mm} by ${area.height_mm} millimetres`}>
            {background&&<image href={background.url} x={background.x} y={background.y} width={background.width} height={background.height}/>}
            <rect width={area.width_mm} height={area.height_mm} fill={background?"transparent":"white"} stroke="#778ba8" strokeDasharray="3 2"/>
            {draft.placements.filter(p=>p.side===side&&!invalid).map(p=>{const a=artworks.find(a=>a.id===p.asset_id);return <g key={p.asset_id}><image href={a?.url} x={p.x_mm} y={p.y_mm} width={p.width_mm} height={p.height_mm} preserveAspectRatio="none" onPointerDown={e=>pointerStart(e,p)}/>{selected===p.asset_id&&<><rect x={p.x_mm} y={p.y_mm} width={p.width_mm} height={p.height_mm} fill="none" stroke="#125ac1" strokeWidth="1" pointerEvents="none"/><rect x={p.x_mm+p.width_mm-5} y={p.y_mm+p.height_mm-5} width="10" height="10" fill="#125ac1" onPointerDown={e=>pointerStart(e,p,true)} style={{cursor:"nwse-resize"}}/></>}</g>;})}
          </svg></div><p className="design-note">{placement?"Arrow keys move the selected artwork 1 mm (Shift: 10 mm). ":""}{background?"Calibrated synthetic polo surface. Mockups show perspective and fabric light.":templateError||previewReason||"Loading garment surface…"} Order creation must recheck every selected size.</p><details><summary>Printable areas by order size</summary><ul>{rules.areas.filter(a=>a.side===side).map(a=><li key={a.size}>{a.size}: {a.width_mm} × {a.height_mm} mm; surface origin {a.origin_x_mm}, {a.origin_y_mm} mm</li>)}</ul></details></>:<p>No configured printable area. This side is unavailable.</p>}
        </section>
        <section className="design-panel"><h2>Artwork ({artworks.length} of 5)</h2><fieldset disabled={busy}>
          <label>Upload artwork<input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={e=>{void addFiles(e.target.files);e.target.value="";}}/></label><p className="design-note">PNG, JPEG, WebP · 10 MiB each · 16 million pixels. Server checks run before saving.</p>
          <div className="design-artwork-list">{artworks.map(a=><button key={a.id} aria-pressed={selected===a.id} onClick={()=>{setSelected(a.id);setSide(draft.placements.find(p=>p.asset_id===a.id)!.side);}}><img src={a.url} alt=""/>{a.name}</button>)}</div>
          {placement&&artwork&&<><label>Artwork side<select value={placement.side} onChange={e=>{const next=e.target.value as Side;replace({...placement,side:next});setSide(next);}}>{(["Front","Back"] as const).filter(s=>rules.areas.some(a=>a.side===s)).map(s=><option key={s}>{s}</option>)}</select></label>
            <h3>Quick placement</h3><div className="design-shortcuts">{(["Left chest","Right chest","Centre"] as const).map(name=><button key={name} disabled={!area} onClick={()=>area&&replace(shortcut(placement,area,name))}>{name}</button>)}</div><p className="design-note">Chest sides are wearer-relative in the front view.</p>
            <h3>Placement · mm</h3><div className="design-numbers">{(["x_mm","y_mm","width_mm","height_mm"] as const).map(field=><label key={field}>{field.replace("_mm","")}<input type="number" min={field==="x_mm"||field==="y_mm"?0:0.1} step="0.1" value={Number.isFinite(placement[field])?Math.round(placement[field]*1000)/1000:""} onChange={e=>replace({...placement,[field]:e.target.valueAsNumber})}/></label>)}</div>
            <button onClick={()=>{setArtworks(artworks.filter(a=>a.id!==selected));change({...draft,placements:draft.placements.filter(p=>p.asset_id!==selected)});setSelected(null);}}>Remove from draft</button>
            <button onClick={()=>setRemoving(true)}>Remove background</button>
            {artwork.original&&<button onClick={()=>{
              const original=artwork.original!;
              setArtworks(artworks.map(a=>a.id===artwork.id?{id:a.id,name:a.name,...original}:a));
              release(artwork.url);
              replace({...placement,processing_method:"Original",original_asset_id:undefined});
            }}>Restore original</button>}
          </>}
        </fieldset></section>
      </div>}
      {invalid&&<p role="alert" className="design-alert">{invalid}</p>}
      <div className="design-actions"><a href={back}>Back</a><a href="/designs">My designs</a><button disabled={busy||!!invalid||needsReview} title={invalid||(needsReview?"Reload the current product rules first":undefined)} onClick={()=>void save()}>Save immutable version</button><button disabled={busy||!!invalid||needsReview} title={invalid||(needsReview?"Reload the current product rules first":undefined)} onClick={()=>void save(true)}>Save and continue to order</button><p>Review quantities and a server-priced quote before submitting an order.</p></div>
      {removing&&artwork&&placement&&<BackgroundDialog url={artwork.original?.url??artwork.url} onClose={closeRemoval} onApply={(blob,method)=>{
        const url=remember(blob);
        if(artwork.original)release(artwork.url);
        setArtworks(artworks.map(a=>a.id===artwork.id?{...a,original:a.original??{url:a.url,file:a.file,mime:a.mime,uploaded:a.uploaded,ticket:a.ticket},file:blob,mime:"image/png",url,uploaded:undefined,ticket:undefined}:a));
        replace({...placement,processing_method:method});
        closeRemoval();
      }}/>}
    </>}
  </main>;
}
