"use client";
import {Icon} from "@weavelink/auth/icon";
import {problemText} from "../../../lib/problem";
import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import {useEffect,useRef,useState,useMemo} from "react";
import type {CSSProperties,PointerEvent} from "react";
import {configuration,checkPlacement,isSleeve,pilotStyles,printRegion,recentre,rotatedBox,rulesForPhoto,shortcut,trimColours,validateConfiguration} from "../../../../../../packages/domain/design/model";
import type {Configuration,Placement,PrintSide,Rules,Side,Trims} from "../../../../../../packages/domain/design/model";
import {artworkMime} from "../../../../../../packages/domain/design/image-type";
import {calibratedRules,previewSupport,previewTrimColours,surfaceFor} from "../../../../../../packages/domain/design/calibration";
import {gradientNote,printMethodLabel,printProblem,type PrintRule} from "../../../../../../packages/domain/catalog/print-rules";
import {loadTemplates,editorBackground,printLookUrl,darkGarment} from "../../../lib/design-preview/render.js";
import {PhotoPreview} from "./photo-preview";
import {spinFor} from "./spin-view";
import {sleeveBackground} from "./model-view";
import {BackgroundDialog} from "./background-dialog";
import {VectorDialog} from "./vector-dialog";
import {EditDialog} from "./edit-dialog";
import {keepShape} from "./artwork-ai";
import {DesignJourney,currentDesignJourney} from './journey';
import {UnsavedGuard,leaveTo} from "@weavelink/auth/unsaved-guard";
import {OrderCheck} from "./order-check";
import {TextFields,newText,renderText,type TextSpec} from "./text-tool";
import {Spinner} from "./spinner";
import {Info} from "./info";
import {useTryOnSession} from "./personal-tryon";
import {downloadApprovalPdf} from "../../../lib/approval-pdf";
const sideLabel=(s:string)=>({Front:"Front",Back:"Back",LeftSleeve:"Left sleeve",RightSleeve:"Right sleeve"} as Record<string,string>)[s]??s;

type Artwork={id:string;copyOf?:string;url:string;file?:Blob;mime:string;name:string;original?:{url:string;file?:Blob;mime:string;uploaded?:string;ticket?:string};uploaded?:string;ticket?:string;vector?:{file:Blob;ticket?:string};text?:TextSpec;textWidth?:number};
type Saved={design_id:string;design_version_id:string;version:number;product_version_id:string};
type Version={version:number;created_at:string;product_version_id:string};
async function api(url:string,init?:RequestInit){
  const response=await fetch(url,{...init,cache:"no-store"});
  const body=await response.json();
  if(!response.ok)throw new Error(`${body.error?.code??response.status}: ${body.error?.message??"Request failed"}${body.error?.field_errors?Object.entries(body.error.field_errors).map(([k,v])=>` · ${k}: ${v}`).join(""):""}${body.error?.request_id?` · ${body.error.request_id}`:""}`);
  return body;
}
// Save the design as shown, garment photo plus artwork, without guides or selection handles.
async function saveDesignPng(svg:SVGSVGElement|null,name:string){
  if(!svg)return;const copy=svg.cloneNode(true) as SVGSVGElement;
  copy.querySelectorAll("g.dt-guides,g.dt-canvas-ui,rect,polygon,circle,path,title").forEach(n=>n.remove());
  await Promise.all([...copy.querySelectorAll("image")].map(async im=>{const href=im.getAttribute("href");if(!href||href.startsWith("data:"))return;
    const blob=await (await fetch(href)).blob();im.setAttribute("href",await new Promise<string>(ok=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.readAsDataURL(blob);}));}));
  const vb=svg.viewBox.baseVal,w=2000,h=Math.round(w*vb.height/vb.width);
  copy.setAttribute("width",String(w));copy.setAttribute("height",String(h));copy.removeAttribute("style");copy.setAttribute("xmlns","http://www.w3.org/2000/svg");
  const img=new Image();img.src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:"image/svg+xml"}));await img.decode();
  const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d")!.drawImage(img,0,0,w,h);URL.revokeObjectURL(img.src);
  const a=document.createElement("a");a.download=name;a.href=c.toDataURL("image/png");a.click();
}
const icon=(d:string)=><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
const railIcons={product:icon("M8 3 4 5.5 2.5 10l3 1.2V21h13V11.2l3-1.2L20 5.5 16 3a4 4 0 0 1-8 0Z"),upload:icon("M12 15V4m0 0-4 4m4-4 4 4M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"),layers:icon("m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"),history:icon("M3 12a9 9 0 1 0 3-6.7M3 4v4h4m5-1v5l3 2"),text:icon("M5 6V4h14v2M12 4v16m-3 0h6"),download:icon("M12 4v11m0 0-4-4m4 4 4-4M5 19h14")};
const lockIcon=(locked:boolean)=><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d={locked?"M8 11V8a4 4 0 0 1 8 0v3":"M8 11V8a4 4 0 0 1 7.5-2"}/></svg>;
const swatchHex:Record<string,string>={White:"#ffffff",Black:"#1c1c1c",Navy:"#263442",Grey:"#a3a8af",Burgundy:"#7a1f2b","Royal blue":"#2453a6",Yellow:"#f2c230",Orange:"#eb6e1f",Green:"#2e8b57","Khaki grey":"#6e7378"};
export function DesignWorkspace({materialVariants=[],productId,designId,back,initialMode="design",linkedArtwork,fromOrder=false,autoCheck=false,trackingEnabled=false,tryOnEnabled=false,initialMaterial,initialColour}:{initialMaterial?:string;initialColour?:string;materialVariants?:{material:string;product_id:string;base_unit_price_vnd:number}[];productId:string;designId?:string;back:string;initialMode?:"design"|"mockups"|"try-on";linkedArtwork?:string;fromOrder?:boolean;autoCheck?:boolean;trackingEnabled?:boolean;tryOnEnabled?:boolean}){
  const [optionNotice,setOptionNotice]=useState("");
  const [rules,setRules]=useState<Rules|null>(null),[draft,setDraft]=useState<Configuration>({color:"",material:"",print_method:"",placements:[]});
  const [artworks,setArtworks]=useState<Artwork[]>([]),[selected,setSelected]=useState<string|null>(null),[side,setSide]=useState<PrintSide>("Front");
  const [zoom,setZoom]=useState(100),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
  const [saved,setSaved]=useState<Saved|null>(null),[versions,setVersions]=useState<Version[]>([]),[needsReview,setNeedsReview]=useState(false);
  const key=useRef<{payload:string;key:string}|null>(null),urls=useRef(new Set<string>()),canvas=useRef<SVGSVGElement>(null);
  const draftDirty=useRef(false);
  const drag=useRef<{id:string;x:number;y:number;p:Placement;resize:boolean}|null>(null);
  const [lockRatio,setLockRatio]=useState(true),[vectoring,setVectoring]=useState(false),[editing,setEditing]=useState(false);
  const [looks,setLooks]=useState<Record<string,string>>({}),stage=useRef<HTMLDivElement>(null),pan=useRef<{x:number;y:number;left:number;top:number}|null>(null);
  const [view,setView]=useState<"design"|"mockups"|"try-on">(initialMode);
  const [removing,setRemoving]=useState(false);
  const [panel,setPanel]=useState<"product"|"upload"|"text"|"layers"|"history">("product");
  // Owner request 2026-12-19: Quick placement can keep the size; each artwork can be locked (Mockups locks by default).
  const [lockSize,setLockSize]=useState(false),[locks,setLocks]=useState<Record<string,boolean>>({});
  // Locks are kept per mode, so Mockups always opens with every artwork locked.
  const lockKey=(id:string)=>(view==="design"?"design:":"mockups:")+id,isLocked=(id:string)=>locks[lockKey(id)]??view!=="design";
  const toggleLock=(id:string)=>setLocks(m=>({...m,[lockKey(id)]:!isLocked(id)}));
  // Ruler crosshair on the 2D canvas: follows the pointer, else marks the selected artwork's X/Y corner.
  const [hover,setHover]=useState<{x:number;y:number}|null>(null);
  const [textDraft,setTextDraft]=useState<TextSpec|null>(null),textJob=useRef(0);
  // Personal try-on photos and results live here so switching to Mockups or editing the design keeps them.
  const tryOn=useTryOnSession();
  // Owner request 2026-12-19: the tools panel and the properties panel can be closed, and resized by dragging their inner edge.
  const [leftOpen,setLeftOpen]=useState(true),[rightOpen,setRightOpen]=useState(true),[widths,setWidths]=useState<{left?:number;right?:number}>({});
  const clampWidth=(edge:"left"|"right",w:number)=>Math.round(Math.max(edge==="left"?220:240,Math.min(edge==="left"?520:520,w)));
  function resizer(edge:"left"|"right",width:number){
    const pane=(el:Element)=>{const box=el.closest<HTMLElement>(".dt-workspace,.dt-mockup-edit");return {box,width:box?.querySelector<HTMLElement>(edge==="left"?".dt-panel":".dt-props")?.getBoundingClientRect().width??0};};
    return <div role="separator" aria-orientation="vertical" aria-valuenow={widths[edge]??width} aria-valuemin={edge==="left"?220:240} aria-valuemax={520} tabIndex={0} className={`dt-resize is-${edge}`} aria-label={edge==="left"?"Resize tools panel":"Resize properties panel"} title="Drag to resize"
      onKeyDown={e=>{if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;e.preventDefault();const step=(e.key==="ArrowRight"?16:-16)*(edge==="left"?1:-1);setWidths(m=>({...m,[edge]:clampWidth(edge,pane(e.currentTarget).width+step)}));}}
      onPointerDown={e=>{const {box,width}=pane(e.currentTarget),el=e.currentTarget,start=e.clientX;if(!box||!width)return;e.preventDefault();el.setPointerCapture(e.pointerId);let last=width;
        // While dragging only the CSS width changes, so the heavy canvas and mockups do not re-render on every move.
        const move=(m:{clientX:number})=>{last=clampWidth(edge,width+(m.clientX-start)*(edge==="left"?1:-1));box.style.setProperty(`--dt-${edge}`,`${last}px`);};
        const up=()=>{el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",up);el.removeEventListener("pointercancel",up);setWidths(m=>({...m,[edge]:last}));};
        el.addEventListener("pointermove",move);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);}}/>;
  }
  const paneStyle=(right:number)=>({"--dt-left":leftOpen?`${widths.left??304}px`:"0px","--dt-right":rightOpen?`${widths.right??right}px`:"2.75rem"}) as CSSProperties;
  const pendingRemoval=useRef(linkedArtwork);
  const [revision,setRevision]=useState(0);
  const [preview,setPreview]=useState<{id:string;key:string;mode:string}|null>(null),[previewError,setPreviewError]=useState(""),[previewAttempt,setPreviewAttempt]=useState(0);
  const previewKey=JSON.stringify([draft,rules?.product_version_id,revision]);
  const [background,setBackground]=useState<{url:string;x:number;y:number;width:number;height:number}|null>(null);
  const [templateError,setTemplateError]=useState("");
  // Memoised so the photo effect below only reruns when the product, material or colour changes.
  const support=useMemo(()=>rules?previewSupport(rules.photos,{color:draft.color,material:draft.material}):{reason:"Loading product rules."} as ReturnType<typeof previewSupport>,[rules,draft.color,draft.material]);
  const previewReason=needsReview?"Review current product rules before previewing.":!rules||!calibratedRules(rules)?"Mockup photos for this product are not ready yet. Your design is saved and can still be ordered.":support.reason;
  const sleeveSpin=spinFor(rules?.style,draft.color),{collar:collarHex,cuffs:cuffHex}=previewTrimColours(draft.trims);
  useEffect(()=>{
    let active=true;setBackground(null);setTemplateError("");
    if(view!=="design")return;
    if(isSleeve(side)&&sleeveSpin&&rules?.style==="polo"){
      void sleeveBackground(sleeveSpin,side,{collar:collarHex,cuffs:cuffHex}).then(image=>{
        if(active)setBackground(image);
      }).catch(()=>{if(active)setTemplateError("Sleeve preview unavailable. Reload product rules to retry.");});
    }else if(!previewReason&&support.colour&&!isSleeve(side)){const p=support.photos?.[side==="Front"?"front":"back"],one={url:p?`/api/catalog/images/${p.asset_id}`:"",frame:p?.frame};
      const set=p?{[side==="Front"?"front":"back"]:one}:{};
      void loadTemplates(false,set).then(()=>{if(active)setBackground(editorBackground(side,support.colour!,{colour:support.colour,photos:set,surface:surfaceFor(rules!.areas),material:draft.material,trims:{collar:collarHex,cuffs:cuffHex}}));}).catch(()=>{if(active)setTemplateError("Template read failed. Reload product rules to retry; the physical draft is retained.");});}
    return()=>{active=false;};
  },[view,previewReason,support.colour,support.photos,side,rules,draft.material,sleeveSpin,collarHex,cuffHex]);
  function switchMode(mode:"design"|"mockups"|"try-on"){
    setView(mode);const url=new URL(window.location.href);
    if(mode==="design")url.searchParams.delete("mode");else url.searchParams.set("mode",mode);
    window.history.replaceState(window.history.state,"",url);
  }
  /** Puts processed artwork in place of the selected one; the first upload stays as its original. */
  function applyArtwork(blob:Blob,method:Placement["processing_method"],svg?:Blob,at:Placement|undefined=placement){
    if(!artwork||!at)return;
    const url=remember(blob);
    if(artwork.original)release(artwork.url);
    setArtworks(artworks.map(a=>a.id===artwork.id?{...a,original:a.original??{url:a.url,file:a.file,mime:a.mime,uploaded:a.uploaded,ticket:a.ticket},file:blob,mime:"image/png",url,uploaded:undefined,ticket:undefined,vector:svg?{file:svg}:undefined}:a));
    replace({...at,processing_method:method});
  }
  /** Hand edits: after a crop, the part that is left keeps its place and size on the garment. */
  function applyEdit(blob:Blob,left:{x:number;y:number;width:number;height:number}){
    if(!placement)return;
    const {width_mm:w,height_mm:h}=placement,turn=(placement.rotation_deg??0)*Math.PI/180,dx=(left.x+left.width/2-.5)*w,dy=(left.y+left.height/2-.5)*h,width_mm=w*left.width,height_mm=h*left.height;
    // Stored as a browser edit: only the AI cut-out keeps its own label.
    applyArtwork(blob,placement.processing_method==="SubjectSegmentation"?"SubjectSegmentation":"SolidBackgroundRemoval",undefined,{...placement,width_mm,height_mm,
      x_mm:placement.x_mm+w/2+dx*Math.cos(turn)-dy*Math.sin(turn)-width_mm/2,y_mm:placement.y_mm+h/2+dx*Math.sin(turn)+dy*Math.cos(turn)-height_mm/2});
    setEditing(false);
  }
  /** After a crop the original has another shape, so its print size is worked out again. */
  async function restoreOriginal(){
    if(!artwork?.original||!placement||!area)return;
    const original=artwork.original,size=await keepShape(original.url,artwork.url).catch(()=>null);
    setArtworks(list=>list.map(a=>a.id===artwork.id?{id:a.id,name:a.name,...original}:a));release(artwork.url);
    const at=size?scaled({...placement,height_mm:placement.width_mm*size.height/size.width},placement.width_mm,area):placement;
    replace({...at,processing_method:"Original",original_asset_id:undefined});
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
    setPreviewError("");
    // Edits made beside the mockup re-check the rules after a short pause; the last checked preview stays shown meanwhile.
    const wait=new Promise(ok=>setTimeout(ok,preview?400:0));
    void wait.then(()=>active?api(`/api/designs/workspace?product_id=${productId}`,{signal:controller.signal}):Promise.reject(new Error("cancelled"))).then(data=>{
      if(!active)return;
      if(data.rules.product_version_id!==rules.product_version_id){setNeedsReview(true);throw new Error("STALE_PRODUCT: Product rules changed. Reload rules for review before previewing.");}
      validateConfiguration(draft,data.rules);
      setPreview({id:crypto.randomUUID(),key:previewKey,mode:view});
    }).catch(e=>{if(active&&e?.message!=="cancelled")setPreviewError(controller.signal.aborted?"Preview validation timed out. Retry; your draft is retained.":e instanceof Error?e.message:"Preview validation failed.");}).finally(()=>clearTimeout(timeout));
    return()=>{active=false;clearTimeout(timeout);controller.abort();};
  },[view,previewKey,previewAttempt,rules,needsReview,productId]);
  function markDirty(value:boolean){draftDirty.current=value;setDirty(value);}
  function change(next:Configuration){setDraft(next);markDirty(true);setRevision(n=>n+1);setMessage("");key.current=null;}
  async function load(version?:number){
    setBusy(true);setError("");
    try{
      const model=await api(`/api/designs/workspace?product_id=${productId}`);setRules(model.rules);
      const id=designId??saved?.design_id;
      if(id){
        const data=await api(`/api/designs/${id}${version?`?version=${version}`:""}`),d=data.design;
        if(d.product_id!==productId)throw new Error("The saved design belongs to a different product.");
        const config=configuration(d.configuration);
        if(d.product_version_id!==model.rules.product_version_id)config.placements=recentre(config.placements,d.areas,model.rules.areas);
        setDraft(config);setSaved({design_id:id,design_version_id:d.design_version_id,version:d.current_version,product_version_id:d.product_version_id});setVersions(data.versions);
        setArtworks(config.placements.map(p=>({id:p.asset_id,url:`/api/designs/images/${p.asset_id}`,mime:"image/png",name:"Saved artwork",uploaded:p.asset_id,
          ...(p.original_asset_id?{original:{url:`/api/designs/images/${p.original_asset_id}`,mime:"image/png",uploaded:p.original_asset_id}}:{})})));
        const target=pendingRemoval.current;
        pendingRemoval.current=undefined;
        const linked=target?config.placements.find(p=>p.asset_id===target):undefined;
        const first=linked??config.placements[0];
        // A reload after saving keeps the side being edited (and its selection) instead of jumping back to the first placement's side.
        setSide(prev=>linked?linked.side:config.placements.some(p=>p.side===prev)?prev:first?.side??(model.rules.areas.some((a:{side:PrintSide})=>a.side==="Front")?"Front":model.rules.areas[0]?.side??"Front"));
        setSelected(prev=>linked?linked.asset_id:config.placements.some(p=>p.asset_id===prev)?prev:first?.asset_id??null);
        if(linked)setRemoving(true);
        else if(target){
          closeRemoval();
          setError("NOT_FOUND: Artwork not found in this design.");
        }
        setNeedsReview(d.product_version_id!==model.rules.product_version_id);markDirty(!!version&&version!==d.current_version);
      }else{{const r:Rules=model.rules,material=r.materials.find(m=>m===initialMaterial)??r.materials[0]??"",shades=r.material_colors?.[material]?.length?r.material_colors[material]:r.colors,color=shades.find(c=>c===initialColour)??shades[0]??"";
        // Preselect the first print method that passes the fabric rules, so a new draft never opens in an error state.
        const method=r.methods.find(m=>!m.code||!printProblem(m as typeof m&PrintRule,r.fabrics?.find(f=>f.label===material),r.light_colors?.includes(color),r.overrides))??r.methods[0];
        setDraft({color,material,print_method:method?.id??"",placements:[]});}setSide(model.rules.areas.some((a:{side:PrintSide})=>a.side==="Front")?"Front":model.rules.areas[0]?.side??"Front");}
    }catch(e){setError(e instanceof Error?e.message:"Unable to load workspace.");}finally{setBusy(false);}
  }
  useEffect(()=>{void load();return()=>{for(const url of urls.current)URL.revokeObjectURL(url);urls.current.clear();};},[productId,designId]); // The route owns this in-memory draft.
  const placement=draft.placements.find(p=>p.asset_id===selected),artwork=artworks.find(a=>a.id===selected);
  // The largest supported area is only the editing surface; checkout checks each chosen size.
  const area=rules?.areas.filter(a=>a.side===side).sort((a,b)=>b.width_mm*b.height_mm-a.width_mm*a.height_mm)[0];
  // What this side allows: the shapes drawn by Sales Admin for this product, else the style's built-in no-print zones.
  const rulerFont=(background?.width??(area?.width_mm??400)*1.1)/50,ruler=rulerFont*1.5;
  const viewBox=background?background:area?{x:-ruler*1.6,y:-ruler*1.6,width:area.width_mm+ruler*1.6,height:area.height_mm+ruler*1.6}:null;
  // Handles are drawn in millimetres: scaled down on the small sleeve area so they do not cover the artwork.
  const u=area?Math.min(1,Math.max(area.width_mm,area.height_mm)/300):1;
  const placementRules=rules&&rulesForPhoto(rules,draft);
  const zones:ReturnType<typeof printRegion>=placementRules&&area?printRegion(placementRules,area):{block:[]};
  // Keyboard placement: arrows move the selected artwork 1 mm (Shift: 10 mm) and never past the print area.
  function removePlacement(id:string){change({...draft,placements:draft.placements.filter(p=>p.asset_id!==id)});setSelected(null);}
  // Owner request 2026-11-25: remove an image from the library; it also leaves the garment if it was placed.
  // A second placement of the same image is a hidden copy (one asset appears once per design); Uploads lists the image once.
  const family=(a:Artwork)=>artworks.filter(x=>x.id===a.id||x.copyOf===a.id).map(x=>x.id);
  async function removeUpload(a:Artwork){
    const ids=family(a),placed=draft.placements.some(p=>ids.includes(p.asset_id));
    if(placed&&!await confirmDialog("This image is on the garment. Remove it from the garment and from Uploads?"))return;
    for(const x of artworks)if(ids.includes(x.id)&&x.file)release(x.url);
    setArtworks(list=>list.filter(x=>!ids.includes(x.id)));
    if(placed){change({...draft,placements:draft.placements.filter(p=>!ids.includes(p.asset_id))});setSelected(null);}
  }
  const draftRef=useRef(draft),artworksRef=useRef(artworks);draftRef.current=draft;artworksRef.current=artworks;
  const textName=(t:TextSpec)=>`Text: ${t.content.trim().split("\n")[0].slice(0,40)}`;
  async function addText(t:TextSpec){
    if(!area||busy||!t.content.trim())return;setError("");
    try{
      if(draft.placements.length>=5)throw new Error("Place at most five artworks.");
      const r=await renderText(t),k=Math.min(1,area.width_mm/r.width_mm,area.height_mm/r.height_mm),width=r.width_mm*k,height=r.height_mm*k,id=crypto.randomUUID(),cur=draftRef.current;
      setArtworks(list=>[...list,{id,url:remember(r.blob),file:r.blob,mime:"image/png",name:textName(t),text:{...t,size:t.size*k},textWidth:width}]);
      change({...cur,placements:[...cur.placements,initialPlacement({asset_id:id,side,x_mm:(area.width_mm-width)/2,y_mm:Math.min(area.height_mm*.2,area.height_mm-height),width_mm:width,height_mm:height,processing_method:"Original"})]});
      setSelected(id);setTextDraft(null);
    }catch(e){setError(e instanceof Error?e.message:"Unable to add the text.");}
  }
  // Retyping or restyling keeps the text's centre where it was; the newest edit wins.
  const [textEdit,setTextEdit]=useState<{id:string;spec:TextSpec}|null>(null);
  useEffect(()=>{
    if(!textEdit||!textEdit.spec.content.trim())return;const job=++textJob.current;
    const timer=setTimeout(()=>{void renderText(textEdit.spec).then(r=>{
      const a=artworksRef.current.find(x=>x.id===textEdit.id),cur=draftRef.current,p=cur.placements.find(x=>x.asset_id===textEdit.id),box=rules?.areas.filter(x=>x.side===p?.side).sort((m,n)=>n.width_mm*n.height_mm-m.width_mm*m.height_mm)[0];
      if(job!==textJob.current||!a||!p||!box)return;
      const k=Math.min(1,box.width_mm/r.width_mm,box.height_mm/r.height_mm),w=r.width_mm*k,h=r.height_mm*k;
      setArtworks(list=>list.map(x=>x.id===a.id?{...x,url:remember(r.blob),file:r.blob,mime:"image/png",uploaded:undefined,ticket:undefined,name:textName(textEdit.spec),text:{...textEdit.spec,size:textEdit.spec.size*k},textWidth:w}:x));release(a.url);
      replace({...p,width_mm:w,height_mm:h,x_mm:Math.max(0,Math.min(box.width_mm-w,p.x_mm+p.width_mm/2-w/2)),y_mm:Math.max(0,Math.min(box.height_mm-h,p.y_mm+p.height_mm/2-h/2))},cur);setTextEdit(null);
    }).catch(()=>setError("Unable to update the text."));},250);
    return()=>clearTimeout(timer);
  },[textEdit]); // eslint-disable-line react-hooks/exhaustive-deps
  function nudge(e:{key:string;shiftKey:boolean;preventDefault():void}){
    if(!placement||!area||busy||isLocked(placement.asset_id))return;
    if(e.key==="Delete"||e.key==="Backspace"){e.preventDefault();removePlacement(placement.asset_id);return;}const d=e.shiftKey?10:1;
    const move:Record<string,[number,number]>={ArrowLeft:[-d,0],ArrowRight:[d,0],ArrowUp:[0,-d],ArrowDown:[0,d]};const m=move[e.key];if(!m)return;e.preventDefault();
    replace({...placement,x_mm:Math.min(Math.max(placement.x_mm+m[0],0),Math.max(0,area.width_mm-placement.width_mm)),y_mm:Math.min(Math.max(placement.y_mm+m[1],0),Math.max(0,area.height_mm-placement.height_mm))});
  }
  let invalid="";if(rules)try{validateConfiguration(draft,rules);}catch(e){invalid=e instanceof Error?e.message:"Invalid draft";}
  // A logo on a no-print zone stays visible so the customer can drag it off; other problems hide the artwork.
  const onZone=draft.placements.some(p=>zoneOf(p));
  // Owner request 2026-12-17: a logo cannot be moved or resized into a no-print zone (Design canvas, Mockups and the
  // panel alike); it stays at its last allowed place. A logo already on a zone (an older draft) can still be moved off it.
  function zoneOf(p:Placement){
    if(!placementRules)return null;
    const surface=placementRules.areas.filter(a=>a.side===p.side).sort((a,b)=>b.width_mm*b.height_mm-a.width_mm*a.height_mm)[0];
    return surface?checkPlacement(p,placementRules,[surface.size]):null;
  }
  function initialPlacement(p:Placement){
    if(!area||!zoneOf(p))return p;
    const spots=[.15,.35,.5,.65,.85].flatMap(y=>[.5,.25,.75,.1,.9].map(x=>({...p,
      x_mm:Math.max(0,Math.min(area.width_mm-p.width_mm,area.width_mm*x-p.width_mm/2)),
      y_mm:Math.max(0,Math.min(area.height_mm-p.height_mm,area.height_mm*y-p.height_mm/2)),
    })));
    return spots.find(spot=>!zoneOf(spot))??p;
  }
  // A quick placement can land on a pocket or placket: take the nearest free height in the same column.
  function clearSpot(p:Placement,a:{height_mm:number}){
    for(let d=0;d<a.height_mm;d+=10)for(const y_mm of [p.y_mm-d,p.y_mm+d])if(y_mm>=0&&y_mm+p.height_mm<=a.height_mm&&!zoneOf({...p,y_mm}))return {...p,y_mm};
    return p;
  }
  function replace(p:Placement,base=draft){
    const old=base.placements.find(x=>x.asset_id===p.asset_id),problem=zoneOf(p);
    if(problem&&old&&!zoneOf(old)){const text="blocked" in problem?`${problem.blocked} is a no-print area. The logo stays where it was.`:"The artwork must stay on the garment.";if(message!==text)setMessage(text);return;}
    change({...base,placements:base.placements.map(x=>x.asset_id===p.asset_id?p:x)});}
  function setTrim(part:keyof Trims,colour:string|undefined){const trims={...draft.trims,[part]:colour};if(!colour)delete trims[part];const rest={...draft};delete rest.trims;change(Object.keys(trims).length?{...rest,trims}:rest);}
  // Sleeve artwork turns about its centre; it is pulled back inside the sleeve area if its turned corners would stick out.
  function rotate(p:Placement,deg:number){const a=rules?.areas.filter(x=>x.side===p.side).sort((m,n)=>n.width_mm*n.height_mm-m.width_mm*m.height_mm)[0];if(!a||!Number.isFinite(deg))return;
    const r=Math.max(-180,Math.min(180,Math.round(deg))),b=rotatedBox({...p,rotation_deg:r}),k=Math.min(1,a.width_mm/b.width_mm,a.height_mm/b.height_mm),w=p.width_mm*k,h=p.height_mm*k,bw=b.width_mm*k,bh=b.height_mm*k;
    const cx=Math.max(bw/2,Math.min(a.width_mm-bw/2,p.x_mm+p.width_mm/2)),cy=Math.max(bh/2,Math.min(a.height_mm-bh/2,p.y_mm+p.height_mm/2));
    replace({...p,rotation_deg:r,width_mm:w,height_mm:h,x_mm:cx-w/2,y_mm:cy-h/2});}
  function remember(blob:Blob){const url=URL.createObjectURL(blob);urls.current.add(url);return url;}
  function release(url:string){if(urls.current.delete(url))URL.revokeObjectURL(url);}
  async function addFiles(files:FileList|null){
    if(!files)return;setError("");setBusy(true);
    const added:Artwork[]=[],placements:Placement[]=[];
    try{
      if(draft.placements.length+files.length>5)throw new Error("Place at most five artworks.");
      if(!area)throw new Error("No printable area is configured for this side.");
      for(const file of Array.from(files)){
        if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>10485760||!file.size)throw new Error("Use PNG/JPEG/WebP up to 10 MiB each.");
        if(artworkMime(new Uint8Array(await file.slice(0,12).arrayBuffer()))!==file.type)throw new Error("Artwork bytes do not match its declared file type.");
        const image=await createImageBitmap(file);
        if(image.width*image.height>16000000){image.close();throw new Error("Artwork must be at most 16 million pixels.");}
        const width=Math.min(70,area.width_mm,area.height_mm*image.width/image.height),height=width*image.height/image.width;
        const id=crypto.randomUUID(),url=remember(file);image.close();added.push({id,url,file,mime:file.type,name:file.name});
        placements.push(initialPlacement({asset_id:id,side,x_mm:(area.width_mm-width)/2,y_mm:isSleeve(side)?(area.height_mm-height)/2:0,width_mm:width,height_mm:height,processing_method:"Original"}));
      }
      setArtworks([...artworks,...added]);change({...draft,placements:[...draft.placements,...placements]});setSelected(added[0]?.id??selected);
    }catch(e){for(const a of added){URL.revokeObjectURL(a.url);urls.current.delete(a.url);}setError(e instanceof Error?e.message:"Unable to decode artwork.");}finally{setBusy(false);}
  }
  // Owner request 2026-11-25: Uploads is a library; a click or a drop puts the image on the current side (a copy when already placed, since one asset appears once per design).
  async function placeFromLibrary(a:Artwork,at?:{x:number;y:number}){
    if(!area||busy)return;setError("");
    try{
      if(draft.placements.length>=5)throw new Error("Place at most five artworks.");
      let item=a;
      if(draft.placements.some(p=>p.asset_id===a.id)){const blob=a.file??await (await fetch(a.url)).blob();item={id:crypto.randomUUID(),copyOf:a.copyOf??a.id,url:remember(blob),file:blob,mime:blob.type||a.mime,name:a.name,...(a.vector?{vector:{file:a.vector.file}}:{})};}
      const image=await createImageBitmap(item.file??await (await fetch(item.url)).blob());
      const width=Math.min(70,area.width_mm,area.height_mm*image.width/image.height),height=width*image.height/image.width;image.close();
      const x=Math.max(0,Math.min(area.width_mm-width,(at?.x??area.width_mm/2)-width/2)),y=Math.max(0,Math.min(area.height_mm-height,(at?.y??height/2)-height/2));
      if(item!==a)setArtworks(list=>[...list,item]);
      change({...draft,placements:[...draft.placements,initialPlacement({asset_id:item.id,side,x_mm:x,y_mm:y,width_mm:width,height_mm:height,processing_method:"Original"})]});setSelected(item.id);
    }catch(e){setError(e instanceof Error?e.message:"Unable to place artwork.");}
  }
  function dropPoint(e:{clientX:number;clientY:number}){
    const r=canvas.current?.getBoundingClientRect(),vb=canvas.current?.viewBox.baseVal;if(!r||!vb||!r.width)return undefined;
    return {x:vb.x+(e.clientX-r.left)*vb.width/r.width,y:vb.y+(e.clientY-r.top)*vb.height/r.height};
  }
  // Owner request 2026-11-24: resize freely; the aspect ratio is kept unless unlocked, and the logo stays inside the print area.
  function scaled(p:Placement,width:number,a:{width_mm:number;height_mm:number}){
    const ratio=p.height_mm/p.width_mm,max=Math.min(a.width_mm,a.height_mm/ratio),w=Math.max(1,Math.min(max,width)),h=w*ratio;
    const cx=p.x_mm+p.width_mm/2,cy=p.y_mm+p.height_mm/2;
    return {...p,width_mm:w,height_mm:h,x_mm:Math.max(0,Math.min(a.width_mm-w,cx-w/2)),y_mm:Math.max(0,Math.min(a.height_mm-h,cy-h/2))};
  }
  // Owner request 2026-12-22: while dragged, a logo follows the pointer and its part on a no-print zone or off the garment
  // is hidden. The draft keeps the last allowed place, where the logo returns if it is dropped there.
  const [ghost,setGhost]=useState<Placement|null>(null);
  function pointerEnd(){drag.current=null;if(ghost){setGhost(null);replace(ghost);}}
  function pointerStart(e:PointerEvent<SVGElement>,p:Placement,resize=false){
    if(busy)return;e.preventDefault();setSelected(p.asset_id);if(isLocked(p.asset_id))return;e.currentTarget.setPointerCapture(e.pointerId);drag.current={id:p.asset_id,x:e.clientX,y:e.clientY,p,resize};
  }
  function pointerMove(e:PointerEvent<SVGSVGElement>){
    const d=drag.current,rect=canvas.current?.getBoundingClientRect();if(!d||!rect||!area)return;
    const vb=canvas.current!.viewBox.baseVal,dx=(e.clientX-d.x)*vb.width/rect.width,dy=(e.clientY-d.y)*vb.height/rect.height;
    const ratio=d.p.height_mm/d.p.width_mm,keep=lockRatio!==e.shiftKey,grow=keep?Math.max(dx,dy/ratio):0;
    const p=d.resize?keep?{...d.p,width_mm:Math.max(1,Math.min(area.width_mm-d.p.x_mm,(area.height_mm-d.p.y_mm)/ratio,d.p.width_mm+grow)),height_mm:Math.max(1,Math.min(area.width_mm-d.p.x_mm,(area.height_mm-d.p.y_mm)/ratio,d.p.width_mm+grow))*ratio}:{...d.p,width_mm:Math.max(.1,Math.min(area.width_mm-d.p.x_mm,d.p.width_mm+dx)),height_mm:Math.max(.1,Math.min(area.height_mm-d.p.y_mm,d.p.height_mm+dy))}:{...d.p,x_mm:Math.max(0,Math.min(area.width_mm-d.p.width_mm,d.p.x_mm+dx)),y_mm:Math.max(0,Math.min(area.height_mm-d.p.height_mm,d.p.y_mm+dy))};
    const old=draft.placements.find(x=>x.asset_id===p.asset_id);
    if(old&&zoneOf(p)&&!zoneOf(old)){setGhost(p);return;}
    setGhost(null);replace(p);
  }
  // "Save & order" stops at the file check; only from there does the Customer reach the order form.
  const [checking,setChecking]=useState<{designId:string;version:number}|null>(null),[resave,setResave]=useState(false),autoChecked=useRef(false);
  useEffect(()=>{if(autoCheck&&rules&&saved&&!autoChecked.current){autoChecked.current=true;setChecking({designId:saved.design_id,version:saved.version});}},[autoCheck,rules,saved]);
  // A logo swapped in the file check is saved into the design, at the same place and size.
  useEffect(()=>{if(resave){setResave(false);void save(true);}},[resave]); // eslint-disable-line react-hooks/exhaustive-deps
  function swapLogo(assetId:string,file:File){
    if(file.size>10485760){setError("Use PNG/JPEG/WebP up to 10 MiB each.");return;}
    const old=artworks.find(a=>a.uploaded===assetId||a.id===assetId);if(!old)return;
    const id=crypto.randomUUID();
    setArtworks(list=>[...list,{id,url:remember(file),file,mime:file.type,name:file.name}]);
    change({...draft,placements:draft.placements.map(({original_asset_id,...p})=>p.asset_id===old.id?{...p,asset_id:id,processing_method:"Original"}:{...p,...(original_asset_id?{original_asset_id}:{})})});
    setResave(true);
  }
  function toOrder(){const journey=trackingEnabled?currentDesignJourney(productId):null;window.location.assign(`/orders/new?design_id=${checking!.designId}${journey?`&journey_id=${encodeURIComponent(journey)}`:""}`);}
  async function save(continueOrder=false,then?:string){
    if(!rules||busy||invalid||needsReview)return;setBusy(true);setError("");
    try{
      let stagedArtworks=artworks;
      async function stage(files:{file?:Blob;mime:string;vector_for?:number}[]):Promise<{uploaded:string;ticket:string}[]>{
        if(!files.length)return [];
        if(files.some(f=>!f.file))throw new Error("Original artwork is unavailable. Reopen the saved version or choose the image again.");
        const started=await api("/api/designs/images",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"start",files:files.map(a=>({mime:a.mime,size:a.file!.size,vector_for:a.vector_for}))})});
        for(let i=0;i<files.length;i++){
          const response=await fetch(started.uploads[i].url,{method:"PUT",headers:{"Content-Type":files[i].mime},body:files[i].file,redirect:"error"});
          if(!response.ok)throw new Error("Artwork upload failed. Your draft is retained.");
        }
        return started.uploads.map((u:{id:string;ticket:string})=>({uploaded:u.id,ticket:u.ticket}));
      }
      const originals=artworks.filter(a=>a.original&&!a.original.uploaded&&draft.placements.some(p=>p.asset_id===a.id));
      if(originals.length){
        const staged=await stage(originals.map(a=>a.original!));
        stagedArtworks=stagedArtworks.map(a=>{const i=originals.findIndex(o=>o.id===a.id);return i<0?a:{...a,original:{...a.original!,...staged[i]}};});
        setArtworks(stagedArtworks);
      }
      const placed=new Set(draft.placements.map(p=>p.asset_id)),pending=stagedArtworks.filter(a=>!a.uploaded&&placed.has(a.id));
      if(pending.length){
        // Vector files follow the artworks in one request, each naming the PNG it belongs to.
        const vectors=pending.flatMap((a,i)=>a.vector?[{file:a.vector.file,mime:"image/svg+xml",vector_for:i}]:[]);
        const staged=await stage([...pending.map(a=>({file:a.file,mime:a.mime})),...vectors]);
        stagedArtworks=stagedArtworks.map(a=>{const i=pending.findIndex(p=>p.id===a.id);return i<0?a:{...a,...staged[i],...(a.vector?{vector:{...a.vector,ticket:staged[pending.length+vectors.findIndex(v=>v.vector_for===i)].ticket}}:{})};});
        setArtworks(stagedArtworks);
      }
      const config={...draft,placements:draft.placements.map(({original_asset_id,...p})=>{
        const a=stagedArtworks.find(a=>a.id===p.asset_id);
        return {...p,asset_id:a?.uploaded??p.asset_id,...(p.processing_method!=="Original"?{original_asset_id:a?.original?.uploaded??original_asset_id}:{})};
      })};
      const body={product_id:productId,product_version_id:rules.product_version_id,...(saved?{design_id:saved.design_id}:{}),expected_version:saved?.version??0,configuration:config,upload_tickets:stagedArtworks.filter(a=>draft.placements.some(p=>p.asset_id===a.id)).flatMap(a=>[a.ticket,a.original?.ticket,a.ticket&&a.vector?.ticket].filter((t):t is string=>!!t))};
      const payload=JSON.stringify(body);
      if(!key.current||key.current.payload!==payload)key.current={payload,key:crypto.randomUUID()};
      const journey=trackingEnabled?currentDesignJourney(productId):null;
      const result=await api("/api/designs",{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":key.current.key,...(journey?{'X-WeaveLink-Journey':journey}:{})},body:payload});
      setSaved(result);markDirty(false);setMessage(`Saved version ${result.version}.`);
      setVersions(v=>[{version:result.version,created_at:new Date().toISOString(),product_version_id:result.product_version_id},...v.filter(x=>x.version!==result.version)]);
      // A full navigation disposes session-only review buffers after a successful save.
      if(then){leaveTo(then);return;}
      if(continueOrder||fromOrder){setChecking({designId:result.design_id,version:result.version});}
      // Owner request 2026-12-19: Save keeps the customer in the editor (overrides S20 "route to customer designs"); this address now reopens the saved design.
      const url=new URL(window.location.href);url.searchParams.set("design_id",result.design_id);window.history.replaceState(window.history.state,"",url);
    }catch(e){
      const message=problemText(e,"Unable to save. Your draft is retained.");setError(message);
      if(message.startsWith("STALE_PRODUCT:"))setNeedsReview(true);
      if(message.startsWith("INVALID_UPLOAD:")){
        setArtworks(current=>current.map(a=>({...a,...(a.file?{uploaded:undefined,ticket:undefined}:{}),...(a.original?.file?{original:{...a.original,uploaded:undefined,ticket:undefined}}:{})})));key.current=null;
      }
    }finally{setBusy(false);}
  }
  async function approvalPdf(){
    const spin=rules&&spinFor(rules.style,draft.color);if(!rules||!spin)return;setBusy(true);setError("");
    try{await downloadApprovalPdf({spin,material:draft.material,configuration:draft,artworks,product:rules.name,method:methodName?printMethodLabel({code:methodName.code??null,name:methodName.name}):"—",surface:surfaceFor(rules.areas),photos:support.photos,design:saved?`Design version ${saved.version}${dirty?" with unsaved changes":""}`:"Unsaved draft"});}
    catch(e){setError(e instanceof Error?e.message:"Could not create the PDF. Try again.");}finally{setBusy(false);}
  }
  async function reloadRules(){setBusy(true);try{const data=await api(`/api/designs/workspace?product_id=${productId}`);setRules(data.rules);setNeedsReview(false);markDirty(true);setMessage("Rules reloaded. Review options and placement before saving.");key.current=null;}catch(e){setError(e instanceof Error?e.message:"Rules unavailable.");}finally{setBusy(false);}}
  // Printify-style editor: top bar (back, modes, status, save), tool rail + panel, canvas, properties.
  const disabledSave=busy||!!invalid||needsReview,saveTitle=invalid||(needsReview?"Reload the current product rules first":undefined);
  const methodName=rules?.methods.find(m=>m.id===draft.print_method);
  // Owner request 2026-11-25: the design canvas shows each artwork as the chosen print method would.
  const lookCode=(methodName?.code??"")+(darkGarment(support.colour)?"|d":"")+(draft.artwork_gradient?"|g":"")+"|"+(draft.artwork_colors??""),lookMm=(id:string)=>Math.max(5,Math.round((draft.placements.find(p=>p.asset_id===id)?.width_mm??100)/5)*5),lookKey=artworks.map(a=>a.url+lookMm(a.id)).join(",")+"|"+lookCode;
  useEffect(()=>{let active=true;const code=methodName?.code??"",gradient=draft.artwork_gradient===true;
    for(const a of artworks){const k=a.url+"|"+lookCode+"|"+lookMm(a.id);if(looks[k])continue;void printLookUrl(a.url,code,gradient,lookMm(a.id),draft.artwork_colors,darkGarment(support.colour)).then((u:string)=>{if(active)setLooks(m=>({...m,[k]:u}));}).catch(()=>{});}
    return()=>{active=false;};
  },[lookKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // Owner request 2026-12-17: the artwork panel of Design also sits beside Mockups, so a logo can be adjusted while looking at the photos.
  const locked=!!placement&&isLocked(placement.asset_id);
  // Item 4 (owner request 2026-12-21): warn when an image has too few pixels for its print size (under 150 dpi).
  const [pixels,setPixels]=useState<Record<string,number>>({});
  useEffect(()=>{if(!artwork||artwork.text||pixels[artwork.url])return;const i=new Image();i.onload=()=>setPixels(m=>({...m,[artwork.url]:i.naturalWidth}));i.src=artwork.url;},[artwork,pixels]);
  const dpi=artwork&&placement&&!artwork.text&&pixels[artwork.url]?Math.round(pixels[artwork.url]/(placement.width_mm/25.4)):null,lowRes=dpi!==null&&dpi<150?dpi:null;
  // Owner request 2026-12-19: while a new colour, fabric or side loads, the whole canvas shows a spinner instead of the artwork on a blank garment.
  const garmentLoading=!background&&!templateError&&(isSleeve(side)?!!sleeveSpin:!previewReason&&!!support.colour);
  const textValue=artwork?.text&&placement?(textEdit?.id===artwork.id?textEdit.spec:{...artwork.text,size:artwork.text.size*placement.width_mm/(artwork.textWidth||placement.width_mm)}):null;
  const props=rules?(!rightOpen?<aside className="dt-props is-collapsed" aria-label="Properties"><button type="button" className="dt-expand" aria-label="Open properties panel" title="Open properties panel" onClick={()=>setRightOpen(true)}><span aria-hidden="true">‹</span><span className="dt-expand-label">Properties</span></button></aside>:<aside className="dt-props" aria-label="Selected artwork"><button type="button" className="dt-collapse" aria-label="Close properties panel" title="Close panel" onClick={()=>setRightOpen(false)}><Icon name="next" /></button>{view!=="design"&&draft.placements.length>0&&<div className="dt-field"><span>Artwork to adjust</span><div className="dt-chips">{draft.placements.map((p,i)=><button key={p.asset_id} aria-pressed={p.asset_id===selected} onClick={()=>{setSelected(p.asset_id);setSide(p.side);}}>{sideLabel(p.side)} {i+1}{isLocked(p.asset_id)&&lockIcon(true)}</button>)}</div></div>}{placement&&artwork?<>
        <div className="dt-props-head"><h2>{artwork.text?"Text":"Artwork"}</h2>{locked&&<Info align="end" label="About the lock">Locked so it cannot move or change by mistake. Click Locked to edit it.</Info>}<button type="button" className="dt-lock" aria-pressed={locked} title={locked?"Unlock to move or edit":"Lock position and size"} onClick={()=>toggleLock(placement.asset_id)}>{lockIcon(locked)}{locked?"Locked":"Unlocked"}</button></div>
        <div className="dt-props-thumb"><img src={artwork.url} alt="" style={{background:support.colour??undefined}}/><span>{artwork.name}</span><button type="button" className="dt-btn dt-primary dt-place" title="Finish editing and hide the selection outline" onClick={()=>{setSelected(null);setHover(null);}}>Place</button></div>
        <fieldset className="dt-props-fields" disabled={locked||busy}>
        {textValue&&<TextFields value={textValue} onChange={spec=>setTextEdit({id:artwork.id,spec})}/>}
        {textValue&&!textValue.content.trim()&&<p className="design-note" role="status">Type some text; the garment keeps the last text until then.</p>}
        <div className="dt-field"><span>Quick placement</span><div className="dt-chips">{(isSleeve(placement.side)?["Centre"] as const:["Left chest","Centre chest","Right chest","Centre"] as const).map(name=><button key={name} disabled={!area} onClick={()=>{if(area){replace(clearSpot(shortcut(placement,area,name,lockSize),area));setHover(null);}}}>{name}</button>)}</div>
          <div className="dt-check-row"><label className="dt-check"><input type="checkbox" checked={lockSize} onChange={e=>setLockSize(e.target.checked)}/>Keep current size</label><Info align="end">Quick placement then only moves the artwork. Without it, Left chest and Right chest resize it to chest size (70 mm wide). Centre chest and Centre keep the size.</Info></div></div>
        {area&&<div className="dt-field dt-size"><span>Size · {Math.round(placement.width_mm)} × {Math.round(placement.height_mm)} mm</span><div className="dt-size-row">
          <button type="button" aria-label="Make logo smaller" onClick={()=>replace(scaled(placement,placement.width_mm*0.9,area))}><Icon name="minus" /></button>
          <input type="range" aria-label="Logo size" min={5} max={100} step={1} value={Math.round(100*placement.width_mm/Math.min(area.width_mm,area.height_mm*placement.width_mm/placement.height_mm))} onChange={e=>replace(scaled(placement,Math.min(area.width_mm,area.height_mm*placement.width_mm/placement.height_mm)*e.target.valueAsNumber/100,area))}/>
          <button type="button" aria-label="Make logo larger" onClick={()=>replace(scaled(placement,placement.width_mm*1.1,area))}><Icon name="plus" /></button></div>
          <div className="dt-check-row"><label className="dt-check"><input type="checkbox" checked={lockRatio} onChange={e=>setLockRatio(e.target.checked)}/>Keep proportions</label><Info align="end">{lockRatio?"The logo keeps its shape when resized. Hold Shift while dragging the corner to stretch it freely.":"Width and height change separately. Hold Shift while dragging the corner to keep the shape."}</Info></div></div>}
        {isSleeve(placement.side)&&<div className="dt-field dt-size"><span>Rotation · {Math.round(placement.rotation_deg??0)}°</span><div className="dt-size-row">
          <button type="button" aria-label="Rotate 15° anticlockwise" onClick={()=>rotate(placement,(placement.rotation_deg??0)-15)}><Icon name="turnLeft" /></button>
          <input type="range" aria-label="Rotation in degrees" min={-180} max={180} step={1} value={Math.round(placement.rotation_deg??0)} onChange={e=>rotate(placement,e.target.valueAsNumber)}/>
          <button type="button" aria-label="Rotate 15° clockwise" onClick={()=>rotate(placement,(placement.rotation_deg??0)+15)}><Icon name="turnRight" /></button></div></div>}
        {lowRes&&<p className="design-note dt-warn" role="status">{`Low resolution for this print size: about ${lowRes} dpi. The edges may look blurry when printed. Use a larger image or a vector logo (150 dpi or more, 300 dpi is best), or make it smaller.`}<button type="button" className="dt-btn" onClick={()=>setVectoring(true)}>Turn into a vector logo</button></p>}
        <div className="dt-field"><span>Position &amp; size (mm)</span><div className="design-numbers">{(["x_mm","y_mm","width_mm","height_mm"] as const).map(field=><label key={field}>{({x_mm:"X",y_mm:"Y",width_mm:"W",height_mm:"H"} as const)[field]}<input type="number" min={field==="x_mm"||field==="y_mm"?0:0.1} step="0.1" value={Number.isFinite(placement[field])?Math.round(placement[field]*1000)/1000:""} onChange={e=>{const v=e.target.valueAsNumber,ratio=placement.height_mm/placement.width_mm;replace(lockRatio&&Number.isFinite(v)&&field==="width_mm"?{...placement,width_mm:v,height_mm:v*ratio}:lockRatio&&Number.isFinite(v)&&field==="height_mm"?{...placement,height_mm:v,width_mm:v/ratio}:{...placement,[field]:v});}}/></label>)}</div></div>
        <div className="dt-stack">{!artwork.text&&<><button onClick={()=>setRemoving(true)}>Remove background</button><button onClick={()=>setEditing(true)}>Crop &amp; erase</button><button onClick={()=>setVectoring(true)}>Turn into a vector logo</button></>}
          {artwork.original&&<button onClick={()=>void restoreOriginal()}>Restore original</button>}
          <button className="dt-danger" onClick={()=>{change({...draft,placements:draft.placements.filter(p=>p.asset_id!==selected)});setSelected(null);}}>Delete from garment</button></div></fieldset></>
        :<><h2>Summary</h2><dl className="dt-summary"><div><dt>Fabric</dt><dd>{draft.material||"—"}</dd></div><div><dt>Colour</dt><dd>{draft.color||"—"}</dd></div><div><dt>Print</dt><dd>{methodName?printMethodLabel({code:methodName.code??null,name:methodName.name}):"—"}</dd></div>{draft.trims?.collar&&<div><dt>Collar</dt><dd>{draft.trims.collar}</dd></div>}{draft.trims?.cuffs&&<div><dt>Sleeve cuffs</dt><dd>{draft.trims.cuffs}</dd></div>}<div><dt>Artwork</dt><dd>{draft.placements.length} placed</dd></div></dl><p className="design-note">{draft.placements.length?"Select an artwork on the garment to move, resize or edit it.":"Start with Upload or Text on the left."}</p></>}
      {view==="mockups"&&spinFor(rules.style,draft.color)&&!previewReason&&!invalid&&<div className="dt-pdf-bar"><button type="button" className="dt-btn" disabled={busy} onClick={()=>void approvalPdf()}>{railIcons.download}Download approval PDF</button><Info align="end">Four views (front, back, left and right side) with every artwork and text, where and how big it is printed, part colours and the print method.</Info></div>}</aside>):null;
  return <main className="design-page dt-page">
    {trackingEnabled&&rules&&!busy&&!error&&!needsReview&&<DesignJourney productId={productId} designId={designId}/>}
    <header className="dt-topbar">
      <div className="dt-topbar-left"><a className="dt-back" href={back} aria-label="Back to product">←</a><div><nav className="dt-crumbs" aria-label="Breadcrumb"><a href="/designs">My designs</a><span aria-hidden="true">/</span><span aria-current="page">Design tool</span></nav><h1>{rules?.name??""}</h1></div></div>
      {rules&&<nav className="dt-modes" aria-label="Design modes">{([["design","Design"],["mockups","Mockups"],["try-on","Try on"]] as const).map(([mode,label])=><button key={mode} aria-pressed={view===mode} onClick={()=>switchMode(mode)}>{label}</button>)}</nav>}
      <div className="dt-topbar-right"><span className={`dt-status${dirty?" is-dirty":""}`} aria-live="polite">{busy?<Spinner small label="Working"/>:dirty?"Unsaved changes":saved?`Saved · v${saved.version}`:"New draft"}</span>
        {rules&&<><button className="dt-btn" disabled={disabledSave} title={saveTitle} onClick={()=>void save()}>{fromOrder?"Save and return to order":"Save"}</button>{!fromOrder&&<button className="dt-btn dt-primary" disabled={disabledSave} title={saveTitle} onClick={()=>void save(true)}>Save &amp; order</button>}</>}</div>
    </header>
    {checking&&<OrderCheck key={checking.version} designId={checking.designId} busy={busy||resave} error={error} onClose={()=>setChecking(null)} onContinue={toOrder} onReplace={swapLogo}/>}
    {error&&<div role="alert" className="design-alert dt-alert"><p>{error}</p>{!rules&&<button onClick={()=>void load()} disabled={busy}>Retry</button>}{/^(AUTHENTICATION|SESSION)/.test(error)&&<a href={`/login?return_to=${encodeURIComponent(`/designs/new?product_id=${productId}${designId??saved?.design_id?`&design_id=${designId??saved?.design_id}`:""}`)}`}>Sign in again</a>}
      {error.startsWith("STALE_DESIGN:")&&designId&&<button disabled={busy} onClick={async ()=>{if(await confirmDialog("Discard unsaved changes and reopen the latest saved version?"))void load();}}>Reopen latest version</button>}</div>}
    {message&&!busy&&<p className="dt-message" role="status">{message}</p>}
    {needsReview&&<div className="design-alert dt-alert">This version uses older product rules. Your saved content is intact. <button disabled={busy} onClick={()=>void reloadRules()}>Reload current rules</button></div>}
    {!rules?<div className="dt-loading">{busy&&<Spinner label="Loading product rules"/>}</div>:view!=="design"?<div className={`dt-mockup-edit${view==="try-on"?" is-tryon":""}${rightOpen?"":" is-right-closed"}`} style={paneStyle(320)}><section className="dt-preview" onPointerDownCapture={e=>{if(!(e.target as Element).closest("button,input,label,a"))setSelected(null);}}>{view==="mockups"&&rightOpen&&resizer("right",320)}{previewReason||invalid?<div className="dt-empty"><h2>Preview unavailable</h2><p>{previewReason||invalid}</p><p>Your draft is kept. Go back to Design to review it.</p></div>:previewError?<div className="dt-empty" role="alert"><p>{previewError}</p><button onClick={()=>setPreviewAttempt(n=>n+1)}>Retry</button></div>:preview&&(preview.key===previewKey||preview.mode===view)?<PhotoPreview models={(rules.models??[]).filter(m=>m.color===draft.color)} spin={spinFor(rules.style,draft.color)} method={methodName?.code} configuration={draft} artworks={artworks} colour={support.colour!} photos={support.photos} surface={surfaceFor(rules.areas)} person={view==="try-on"} tryOnEnabled={tryOnEnabled} tryOn={tryOn} revision={revision} previewId={preview.id} validating={preview.mode!==view} selected={selected} locked={draft.placements.filter(p=>isLocked(p.asset_id)).map(p=>p.asset_id)} onEdit={view==="mockups"?(id,r,resize,shift)=>{if(isLocked(id)){setSelected(id);return;}const p=draft.placements.find(x=>x.asset_id===id),a=rules.areas.filter(x=>x.side===p?.side).sort((m,n)=>n.width_mm*n.height_mm-m.width_mm*m.height_mm)[0];if(!p||!a)return;setSelected(id);setSide(p.side as Side);
      const keep=lockRatio!==shift,ratio=p.height_mm/p.width_mm,w=Math.max(1,Math.min(a.width_mm-p.x_mm,resize&&keep?Math.max(r.w,r.h/ratio):r.w)),h=resize&&keep?Math.min(w*ratio,a.height_mm-p.y_mm):Math.min(r.h,a.height_mm-p.y_mm);
      if(r.x===p.x_mm&&r.y===p.y_mm&&r.w===p.width_mm&&r.h===p.height_mm)return;
      replace(resize?{...p,width_mm:resize&&keep?h/ratio:w,height_mm:h}:{...p,x_mm:Math.max(0,Math.min(a.width_mm-p.width_mm,r.x)),y_mm:Math.max(0,Math.min(a.height_mm-p.height_mm,r.y))});}:undefined}/>:<div className="dt-loading"><Spinner label="Checking current product rules"/></div>}</section>{view==="mockups"&&props}</div>:
    <div className={`dt-workspace${leftOpen?"":" is-left-closed"}${rightOpen?"":" is-right-closed"}`} style={paneStyle(272)}>
      <nav className="dt-rail" aria-label="Design tools">{([["product","Product"],["upload","Upload"],["text","Text"],["layers","Layers"],["history","Versions"]] as const).map(([key,label])=><button key={key} aria-pressed={leftOpen&&panel===key} title={leftOpen&&panel===key?"Close panel":undefined} onClick={()=>{if(leftOpen&&panel===key)setLeftOpen(false);else{setPanel(key);setLeftOpen(true);}}}><span>{railIcons[key]}</span>{label}</button>)}</nav>
      <aside className={`dt-panel${leftOpen?"":" is-collapsed"}`} aria-hidden={!leftOpen||undefined}><button type="button" className="dt-collapse" aria-label="Close tools panel" title="Close panel" onClick={()=>setLeftOpen(false)}><Icon name="prev" /></button><fieldset disabled={busy}>
        {panel==="product"&&<><h2 className="dt-heading">Product<Info align="start">Sizes and quantities are chosen when you order.</Info></h2>
          {/* MFG-04 5.6.3–5.6.4 / S20: fabric first, then its colours, then the print methods that pass the four conditions. */}
          <label>Fabric<select value={draft.material} onChange={async e=>{const value=e.target.value,other=!rules.materials.includes(value)?materialVariants.find(v=>v.material===value):undefined;if(other){/* Another material of this style is a different Published product: open Customize for it. */if(dirty&&!await confirmDialog('Switching material opens a different product and discards unsaved changes. Continue?'))return;window.location.assign(`/designs/new?${new URLSearchParams({product_id:other.product_id,return_to:back})}`);return;}
            const offered=rules.material_colors?.[value];const keep=!offered?.length||offered.includes(draft.color);setOptionNotice(keep?"":`${draft.color} is not offered on ${value}; choose another colour.`);change({...draft,material:value,color:keep?draft.color:""});}}>{!draft.material&&<option value="">Choose fabric</option>}{[...rules.materials,...materialVariants.map(v=>v.material).filter(m=>!rules.materials.includes(m))].map(o=><option key={o} value={o}>{o}</option>)}</select></label>
          <div className="dt-field"><span>Colour{draft.color?`: ${draft.color}`:""}</span><div className="dt-swatches" role="radiogroup" aria-label="Colour">{(rules.material_colors?.[draft.material]?.length?rules.material_colors[draft.material]:rules.colors).map(o=><button key={o} type="button" role="radio" aria-checked={draft.color===o} title={o} onClick={()=>{setOptionNotice("");change({...draft,color:o});}}><i style={{background:swatchHex[o]??"#ddd"}}/></button>)}</div></div>
          {optionNotice&&<p className="design-note" role="status">{optionNotice}</p>}
          {pilotStyles[rules.style??""]?.trims.map(part=><div key={part} className="dt-field"><span>{part==="collar"?"Collar":"Sleeve cuffs"}: {draft.trims?.[part]??`Same as body`}</span><div className="dt-swatches" role="radiogroup" aria-label={part==="collar"?"Collar colour":"Sleeve cuff colour"}>
            <button type="button" role="radio" aria-checked={!draft.trims?.[part]} title="Same as body" onClick={()=>setTrim(part,undefined)}><i className="dt-same" style={{background:swatchHex[draft.color]??"#ddd"}}/></button>
            {trimColours(rules,draft.material).map(o=><button key={o} type="button" role="radio" aria-checked={draft.trims?.[part]===o} title={o} onClick={()=>setTrim(part,o)}><i style={{background:swatchHex[o]??"#ddd"}}/></button>)}</div></div>)}
          {pilotStyles[rules.style??""]&&<p className="design-note">Dony confirms available collar and cuff colours before production.</p>}
          <div className="dt-row"><label>Logo colours<input type="number" min={1} max={99} value={draft.artwork_colors??""} placeholder="e.g. 3" onChange={e=>{const n=e.target.valueAsNumber;const rest={...draft};delete rest.artwork_colors;change(Number.isInteger(n)&&n>=1&&n<=99?{...rest,artwork_colors:n}:rest);}}/></label>
            <label className="design-check"><input type="checkbox" checked={draft.artwork_gradient===true} onChange={e=>{const rest={...draft};delete rest.artwork_gradient;change(e.target.checked?{...rest,artwork_gradient:true}:rest);}}/>Gradients</label></div>
          <div className="dt-field"><span>Print method</span><div className="dt-methods">{rules.methods.map(m=>{const problem=m.code?printProblem(m as typeof m&PrintRule,rules.fabrics?.find(f=>f.label===draft.material),rules.light_colors?.includes(draft.color),rules.overrides,{colors:draft.artwork_colors,gradient:draft.artwork_gradient}):null;return <button key={m.id} type="button" aria-pressed={draft.print_method===m.id} disabled={!!problem} title={problem??undefined} onClick={()=>change({...draft,print_method:m.id})}><strong>{printMethodLabel({code:m.code??null,name:m.name})}</strong><small>{problem??(m.max_colors?`Up to ${m.max_colors} colours`:"Unlimited colours")}</small>{!problem&&draft.artwork_gradient&&gradientNote(m.code??null)&&<small>{gradientNote(m.code??null)}</small>}</button>;})}</div></div>
          <button type="button" className="dt-link" onClick={()=>void reloadRules()}>Reload product rules</button></>}
        {panel==="upload"&&<><h2 className="dt-heading">Upload<Info align="start">PNG, JPEG or WebP, up to 10 MB each. At most five artworks per design.</Info></h2><label className="dt-drop">Drop or choose files<input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={e=>{void addFiles(e.target.files);e.target.value="";}}/></label><p className="design-note">{artworks.length} of 5 used</p>
          <h3 className="dt-library-title">Uploaded</h3>{artworks.length?<div className="dt-thumbs">{artworks.filter(a=>!a.copyOf).map(a=><div key={a.id} className="dt-thumb"><button draggable title="Click or drag onto the garment to add" onDragStart={e=>e.dataTransfer.setData("text/weavelink-artwork",a.id)} onClick={()=>void placeFromLibrary(a)}><img src={a.url} alt=""/><span>{a.name}</span>{(()=>{const ids=family(a),sides=[...new Set(draft.placements.filter(p=>ids.includes(p.asset_id)).map(p=>sideLabel(p.side).toLowerCase()))];return sides.length?<small>On {sides.join(" & ")}</small>:null;})()}</button><button type="button" className="dt-thumb-x" aria-label={`Delete ${a.name} from Uploads`} title="Delete from Uploads" onClick={()=>removeUpload(a)}><Icon name="close" /></button></div>)}</div>:<p className="design-note">Images you upload stay here. Click one or drag it onto the garment.</p>}</>}
        {panel==="text"&&<><h2 className="dt-heading">Add text<Info align="start">Text is printed like an image and counts toward the five artworks. Select it on the garment to change it.</Info></h2>{(()=>{const t=textDraft??newText(darkGarment(support.colour));return <><TextFields value={t} onChange={setTextDraft}/>
          <button type="button" className="dt-btn dt-primary dt-wide" disabled={!t.content.trim()||draft.placements.length>=5||!area} onClick={()=>void addText(t)}>Add text to {sideLabel(side).toLowerCase()}</button></>;})()}
          {draft.placements.length>=5&&<p className="design-note">Five artworks are already placed. Delete one to add text.</p>}</>}
        {panel==="layers"&&<><h2>Layers · {sideLabel(side)}</h2>{draft.placements.filter(p=>p.side===side).length?<ul className="dt-layers">{draft.placements.filter(p=>p.side===side).map(p=>{const a=artworks.find(x=>x.id===p.asset_id);return <li key={p.asset_id} className="dt-layer"><button aria-pressed={selected===p.asset_id} onClick={()=>setSelected(p.asset_id)}>{a&&<img src={a.url} alt=""/>}<span>{a?.name??"Artwork"}</span><small>{Math.round(p.width_mm)} × {Math.round(p.height_mm)} mm</small></button><button type="button" className="dt-layer-lock" aria-pressed={isLocked(p.asset_id)} aria-label={isLocked(p.asset_id)?"Unlock":"Lock"} title={isLocked(p.asset_id)?"Locked · click to unlock":"Lock position and size"} onClick={()=>toggleLock(p.asset_id)}>{lockIcon(isLocked(p.asset_id))}</button></li>;})}</ul>:<p className="design-note">No artwork on this side yet. Use Upload to add one.</p>}</>}
        {panel==="history"&&<><h2>Versions</h2>{versions.length?<ol className="dt-history">{versions.map(v=><li key={v.version}><div><strong>Version {v.version}</strong><small>{new Date(v.created_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</small></div>{saved?.version===v.version?<span className="dt-current">Current</span>:<button type="button" onClick={async ()=>{if(!dirty||await confirmDialog("Discard unsaved changes and load this version?"))void load(v.version);}}>Restore</button>}</li>)}</ol>:<p className="design-note">Each save creates a new version of this design. Nothing saved yet.</p>}</>}
      </fieldset></aside>
      <section className="dt-canvas" aria-label="Physical artwork workspace">{leftOpen&&resizer("left",304)}{rightOpen&&resizer("right",272)}
        <div className="dt-canvas-top"><div className="dt-sides" role="tablist">{(["Front","Back","LeftSleeve","RightSleeve"] as const).filter(s=>!isSleeve(s)||rules.areas.some(a=>a.side===s)).map(s=><button key={s} role="tab" aria-selected={side===s} disabled={!rules.areas.some(a=>a.side===s)||busy} onClick={()=>{setSide(s);setSelected(draft.placements.find(p=>p.side===s)?.asset_id??null);}}>{sideLabel(s)}</button>)}</div>{area&&<div className="dt-canvas-tools"><Info align="end" label="About print placement">Place artwork on the garment and outside any red no-print areas. The artwork must fit on each size you order.</Info>
          <button type="button" className="dt-icon-btn" aria-label="Download PNG" title="Download PNG of this side" onClick={()=>{void saveDesignPng(canvas.current,`design-${side.toLowerCase()}.png`).catch(()=>setError("Could not save the PNG. Try again."));}}>{railIcons.download}</button></div>}</div>
        {area?<><div ref={stage} className={`design-canvas-scroll dt-stage${zoom>100?" is-zoomed":""}`} role="region" aria-label="Scrollable physical print area" tabIndex={0} onKeyDown={nudge}
            onDragOver={e=>{if(e.dataTransfer.types.includes("text/weavelink-artwork"))e.preventDefault();}} onDrop={e=>{const a=artworks.find(x=>x.id===e.dataTransfer.getData("text/weavelink-artwork"));if(a){e.preventDefault();void placeFromLibrary(a,dropPoint(e));}}}
            onPointerDown={e=>{const t=e.target as Element;if(!t.closest("[data-art]"))setSelected(null);if(zoom<=100||!stage.current||t.closest("g"))return;pan.current={x:e.clientX,y:e.clientY,left:stage.current.scrollLeft,top:stage.current.scrollTop};}}
            onPointerMove={e=>{const p=pan.current;if(p&&stage.current){stage.current.scrollLeft=p.left-(e.clientX-p.x);stage.current.scrollTop=p.top-(e.clientY-p.y);}}}
            onPointerUp={()=>{pan.current=null;}} onPointerLeave={()=>{pan.current=null;}}><svg ref={canvas} className="design-physical-canvas" viewBox={`${viewBox!.x} ${viewBox!.y} ${viewBox!.width} ${viewBox!.height}`} style={{width:`${zoom}%`,aspectRatio:`${viewBox!.width}/${viewBox!.height}`}} onPointerMove={e=>{pointerMove(e);setHover(dropPoint(e)??null);}} onPointerLeave={()=>setHover(null)} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} role="img" aria-label={`${side} print area, ${area.width_mm} by ${area.height_mm} millimetres`}>
            {background&&<image href={background.url} x={background.x} y={background.y} width={background.width} height={background.height}/>}
            {zones.block.map((z,i)=><g key={i} pointerEvents="none"><polygon points={z.points.map(q=>q.join(",")).join(" ")} fill="rgba(214,40,40,.18)" stroke="#d62828" strokeWidth="1" strokeDasharray="4 2"/><title>{z.label}: no printing</title></g>)}
            {ghost&&<mask id="dt-printable" maskUnits="userSpaceOnUse" x={0} y={0} width={area.width_mm} height={area.height_mm}>
              {zones.outline?<polygon points={zones.outline.map(q=>q.join(",")).join(" ")} fill="#fff"/>:<rect width={area.width_mm} height={area.height_mm} fill="#fff"/>}
              {zones.block.map((z,i)=><polygon key={i} points={z.points.map(q=>q.join(",")).join(" ")} fill="#000"/>)}</mask>}
            {draft.placements.filter(p=>p.side===side&&(!invalid||onZone||isSleeve(p.side))).map(p=>ghost?.asset_id===p.asset_id?ghost:p).map(p=>{const a=artworks.find(a=>a.id===p.asset_id);const turn=p.rotation_deg?`rotate(${p.rotation_deg} ${p.x_mm+p.width_mm/2} ${p.y_mm+p.height_mm/2})`:undefined;return <g key={p.asset_id} data-art><g mask={ghost===p?"url(#dt-printable)":undefined}><image transform={turn} href={(a&&looks[a.url+"|"+lookCode+"|"+lookMm(a.id)])??a?.url} x={p.x_mm} y={p.y_mm} width={p.width_mm} height={p.height_mm} preserveAspectRatio="none" onPointerDown={e=>pointerStart(e,p)}/></g><g transform={turn}>{selected===p.asset_id&&(isLocked(p.asset_id)?<rect x={p.x_mm} y={p.y_mm} width={p.width_mm} height={p.height_mm} fill="none" stroke="#5b6f8f" strokeWidth="1" strokeDasharray="3 2" pointerEvents="none"/>:<><rect x={p.x_mm} y={p.y_mm} width={p.width_mm} height={p.height_mm} fill="none" stroke="#125ac1" strokeWidth="1" pointerEvents="none"/><rect x={p.x_mm+p.width_mm-6*u} y={p.y_mm+p.height_mm-6*u} width={12*u} height={12*u} rx={2*u} fill="#125ac1" stroke="#fff" strokeWidth={1.5*u} onPointerDown={e=>pointerStart(e,p,true)} style={{cursor:"nwse-resize"}}/><g role="button" aria-label="Remove from garment" style={{cursor:"pointer"}} onPointerDown={e=>{e.stopPropagation();e.preventDefault();removePlacement(p.asset_id);}}><title>Remove from garment (Delete key)</title><circle cx={p.x_mm+p.width_mm} cy={p.y_mm} r={8*u} fill="#c0392b" stroke="#fff" strokeWidth={1.5*u}/><path d={`M${p.x_mm+p.width_mm-3*u} ${p.y_mm-3*u}l${6*u} ${6*u}m0 ${-6*u}l${-6*u} ${6*u}`} stroke="#fff" strokeWidth={1.8*u} strokeLinecap="round"/></g></>)}
              {selected===p.asset_id&&<g className="dt-canvas-ui" role="button" aria-label={isLocked(p.asset_id)?"Unlock artwork":"Lock artwork"} style={{cursor:"pointer"}} onPointerDown={e=>{e.stopPropagation();e.preventDefault();toggleLock(p.asset_id);}}><title>{isLocked(p.asset_id)?"Locked · click to unlock":"Lock position and size"}</title><circle cx={p.x_mm} cy={p.y_mm} r={8*u} fill={isLocked(p.asset_id)?"#19334f":"#fff"} stroke={isLocked(p.asset_id)?"#fff":"#19334f"} strokeWidth={1.5*u}/><svg x={p.x_mm-5*u} y={p.y_mm-5*u} width={10*u} height={10*u} viewBox="0 0 24 24" color={isLocked(p.asset_id)?"#fff":"#19334f"} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">{lockIcon(isLocked(p.asset_id)).props.children}</svg></g>}</g></g>;})}
            {(()=>{const W=area.width_mm,H=area.height_mm,fs=rulerFont,R=ruler,T=viewBox!.y+R*.4,L=viewBox!.x+R*.4,ticks=(n:number)=>Array.from({length:Math.floor(n/10)+1},(_,i)=>i*10);
              const shown=ghost??placement,corner=shown&&shown.side===side?{x:shown.x_mm,y:shown.y_mm}:null,g=(drag.current?corner:hover)??corner,show=g&&g.x>=0&&g.x<=W&&g.y>=0&&g.y<=H;
              return <g className="dt-guides" pointerEvents="none" aria-hidden="true">
                {/* The rulers sit on the canvas edges, outside the garment; 0 is the print area's top-left corner. */}
                <rect x={0} y={T} width={W} height={R} rx={R*.2} className="dt-ruler"/><rect x={L} y={0} width={R} height={H} rx={R*.2} className="dt-ruler"/>
                {corner&&shown&&<><rect x={shown.x_mm} y={T} width={shown.width_mm} height={R} className="dt-ruler-mark"/><rect x={L} y={shown.y_mm} width={R} height={shown.height_mm} className="dt-ruler-mark"/></>}
                {ticks(W).map(t=><line key={"x"+t} x1={t} x2={t} y1={T+R} y2={T+R-(t%50?R*.25:R*.45)} className="dt-tick"/>)}{ticks(H).map(t=><line key={"y"+t} y1={t} y2={t} x1={L+R} x2={L+R-(t%50?R*.25:R*.45)} className="dt-tick"/>)}
                {ticks(W).filter(t=>t%100===0).map(t=><text key={"xl"+t} x={t} y={T+R*.42} fontSize={fs*.75} textAnchor="middle" dominantBaseline="middle">{t}</text>)}{ticks(H).filter(t=>t&&t%100===0).map(t=><text key={"yl"+t} x={L+R*.42} y={t} fontSize={fs*.75} textAnchor="middle" dominantBaseline="middle" transform={`rotate(-90 ${L+R*.42} ${t})`}>{t}</text>)}
                {show&&<><line x1={L} x2={W} y1={g.y} y2={g.y} className="dt-crosshair"/><line x1={g.x} x2={g.x} y1={T} y2={H} className="dt-crosshair"/>
                  <text x={Math.min(g.x+fs*.4,W-fs*6.5)} y={Math.max(g.y-fs*.4,fs)} fontSize={fs} strokeWidth={fs*.25} className="dt-guide-label">X {Math.round(g.x)} · Y {Math.round(g.y)} mm</text></>}
              </g>;})()}
          </svg>{garmentLoading&&<div className="dt-stage-busy"><Spinner label="Updating the garment"/></div>}{!draft.placements.some(p=>p.side===side)&&<label className="dt-stage-cta" onClick={()=>setPanel("upload")}>⇪ Add artwork<input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden disabled={busy} onChange={e=>{void addFiles(e.target.files);e.target.value="";}}/></label>}</div>
          <div className="dt-canvas-bottom"><div className="dt-zoom" aria-label="Zoom"><button type="button" aria-label="Zoom out" onClick={()=>setZoom(z=>Math.max(50,z-25))}><Icon name="minus" /></button><span>{zoom}%</span><button type="button" aria-label="Zoom in" onClick={()=>setZoom(z=>Math.min(400,z+25))}><Icon name="plus" /></button></div><Info align="start" label="How to edit on the canvas">Drag an artwork to move it, or its blue corner to resize it. Arrow keys move it 1 mm (Shift: 10 mm); Delete removes it. When zoomed in, drag an empty area to look around.</Info>{!background&&(templateError||previewReason)&&<p className="design-note">{templateError||previewReason}</p>}</div></>:<p className="dt-empty">This side has no printable area.</p>}
      </section>
      {props}
    </div>}
    {invalid&&view==="design"&&<p role="alert" className="design-alert dt-alert">{invalid}</p>}
    {removing&&artwork&&placement&&<BackgroundDialog url={artwork.url} originalUrl={artwork.original?.url} onClose={closeRemoval} onApply={(blob,method)=>{applyArtwork(blob,method);closeRemoval();}}/>}
    {editing&&artwork&&placement&&<EditDialog url={artwork.url} originalUrl={artwork.original?.url} onClose={()=>setEditing(false)} onApply={applyEdit}/>}
    {vectoring&&artwork&&placement&&<VectorDialog url={artwork.url} onClose={()=>setVectoring(false)} onApply={(png,svg)=>{applyArtwork(png,"VectorLogo",svg);setVectoring(false);}}/>}
    <UnsavedGuard dirty={dirty} canSave={!disabledSave} onSave={to=>save(false,to)}/>
  </main>;
}
