"use client";
import {Icon} from "@weavelink/auth/icon";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {Spinner} from "./spinner";
import {Info} from "./info";
import dynamic from "next/dynamic";

const BoothMoments=dynamic(()=>import("./booth-moments"));

const MAX_FILE=10485760,MAX_PIXELS=16000000,MAX_SENT=3000000;
const toBase64=async(blob:Blob)=>{const bytes=new Uint8Array(await blob.arrayBuffer());let s="";for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s);};
const encode=(c:HTMLCanvasElement,type:string,quality?:number)=>new Promise<Blob>((ok,fail)=>c.toBlob(b=>b?ok(b):fail(new Error("Image encoding failed.")),type,quality));

/** Re-draws the photo so EXIF/GPS and other metadata never leave the browser, and bounds its size. */
async function preparePhoto(file:File){
  if(!["image/png","image/jpeg","image/webp"].includes(file.type))throw new Error("Use a PNG, JPEG or WebP photo.");
  if(file.size>MAX_FILE)throw new Error("The photo exceeds 10 MiB.");
  const bitmap=await createImageBitmap(file).catch(()=>{throw new Error("This photo could not be read.");});
  try{
    if(bitmap.width*bitmap.height>MAX_PIXELS)throw new Error("The photo exceeds 16 million pixels.");
    const scale=Math.min(1,1024/bitmap.width,1536/bitmap.height),canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    canvas.getContext("2d")!.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for(const quality of [0.9,0.8,0.65]){const blob=await encode(canvas,"image/jpeg",quality);if(blob.size<=MAX_SENT)return blob;}
    throw new Error("The photo is too detailed to send. Use a smaller photo.");
  }finally{bitmap.close();}
}

// S23 personal photo: session-only, consent per photo, one explicit request; nothing is saved or stored by WeaveLink.
// Owner request 2026-12-19: photos and results stay while the workspace is open (also across Mockups, design edits and Save);
// several photos and results can be kept and browsed, and a result can be downloaded by the customer. They are cleared when the page is left or reloaded.
type Photo={id:string;blob:Blob;url:string;consent:boolean};
type Result={id:string;url:string;photoId:string;revision:number;ext:string};
const MAX_PHOTOS=6;
const CAMERA_WIDTH=1024,CAMERA_HEIGHT=1536;
type CameraFacing="user"|"environment";
export type TryOnSession=ReturnType<typeof useTryOnSession>;
export function useTryOnSession(){
  const [photos,setPhotos]=useState<Photo[]>([]),[results,setResults]=useState<Result[]>([]),[current,setCurrent]=useState<string|null>(null),[index,setIndex]=useState(0);
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const urls=useRef(new Set<string>()),controller=useRef<AbortController|null>(null),job=useRef(0);
  const keep=(blob:Blob)=>{const url=URL.createObjectURL(blob);urls.current.add(url);return url;};
  const drop=(url:string)=>{if(urls.current.delete(url))URL.revokeObjectURL(url);};
  useEffect(()=>()=>{controller.current?.abort();for(const url of urls.current)URL.revokeObjectURL(url);urls.current.clear();},[]);
  function cancel(){job.current++;controller.current?.abort();controller.current=null;setBusy(false);}
  async function addPhoto(file:File){
    setError("");
    if(photos.length>=MAX_PHOTOS){setError(`Keep at most ${MAX_PHOTOS} photos. Remove one first.`);return;}
    try{const blob=await preparePhoto(file),photo={id:crypto.randomUUID(),blob,url:keep(blob),consent:false};setPhotos(list=>[...list,photo]);setCurrent(photo.id);return true;}
    catch(e){setError(e instanceof Error?e.message:"This photo could not be used.");}
  }
  function removePhoto(id:string){
    const p=photos.find(x=>x.id===id);if(!p)return;
    if(busy&&current===id)cancel();
    drop(p.url);for(const r of results)if(r.photoId===id)drop(r.url);
    const rest=photos.filter(x=>x.id!==id);setPhotos(rest);
    setResults(list=>{const next=list.filter(r=>r.photoId!==id);setIndex(i=>Math.max(0,Math.min(i,next.length-1)));return next;});
    if(current===id)setCurrent(rest.at(-1)?.id??null);
  }
  const setConsent=(id:string,consent:boolean)=>setPhotos(list=>list.map(p=>p.id===id?{...p,consent}:p));
  function choose(id:string){setCurrent(id);const last=results.map(r=>r.photoId).lastIndexOf(id);if(last>=0)setIndex(last);}
  async function generate(garment:()=>Promise<Blob>,revision:number){
    const photo=photos.find(p=>p.id===current);if(!photo||!photo.consent||busy)return;
    const id=++job.current,abort=new AbortController();controller.current=abort;setBusy(true);setError("");
    try{
      const response=await fetch("/api/designs/try-on",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",signal:abort.signal,
        body:JSON.stringify({consent:true,revision,person_base64:await toBase64(photo.blob),garment_base64:await toBase64(await garment())})});
      if(!response.ok){const body=await response.json().catch(()=>null);throw new Error(body?.error?.message??"Try-on failed. Your design is unchanged.");}
      const blob=await response.blob();
      if(id!==job.current||response.headers.get("X-Design-Revision")!==String(revision))return;
      const result={id:crypto.randomUUID(),url:keep(blob),photoId:photo.id,revision,ext:blob.type.includes("png")?"png":blob.type.includes("webp")?"webp":"jpg"};
      setResults(list=>{setIndex(list.length);return [...list,result];});
    }catch(e){if(id===job.current&&!abort.signal.aborted)setError(e instanceof Error?e.message:"Try-on failed. Your design is unchanged.");}
    finally{if(id===job.current){setBusy(false);controller.current=null;}}
  }
  return {photos,results,current,index,setIndex,busy,error,setError,addPhoto,removePhoto,setConsent,choose,generate,cancel};
}

export function PersonalTryOn({session,revision,garment,modelPreview,modelChoices}:{session:TryOnSession;revision:number;garment:()=>Promise<Blob>;modelPreview:ReactNode;modelChoices:(active:boolean,showModel:()=>void)=>ReactNode}){
  const {photos,results,current,index,setIndex,busy,error,setError,addPhoto,removePhoto,setConsent,choose,generate,cancel}=session;
  const [preview,setPreview]=useState<"model"|"photo"|"result">(results.length?"result":current?"photo":"model");
  const previewRef=useRef<HTMLDivElement>(null);
  const [showOriginal,setShowOriginal]=useState(false);
  function revealPreview(){
    if(window.matchMedia("(max-width: 799px)").matches)previewRef.current?.scrollIntoView({block:"start"});
  }
  async function showNewPhoto(file:File){
    if(await addPhoto(file)){setPreview("photo");revealPreview();}
  }
  // Owner request 2026-12-19: take the photo with this device's camera. The browser asks for permission; frames stay in the page.
  const video=useRef<HTMLVideoElement>(null),stream=useRef<MediaStream|null>(null),[camera,setCamera]=useState<"off"|"starting"|"on">("off");
  const cameraRequest=useRef(0);
  const [facing,setFacing]=useState<CameraFacing>("user"),[zoom,setZoom]=useState(1);
  const stopCamera=()=>{cameraRequest.current++;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;setCamera("off");};
  async function startCamera(next:CameraFacing="user",switching=false){
    setError("");
    if(!navigator.mediaDevices?.getUserMedia){setError("This browser cannot open the camera here. Choose a photo instead.");return;}
    stopCamera();
    const request=cameraRequest.current;
    setCamera("starting");
    if(!switching)revealPreview();
    try{
      const opened=await navigator.mediaDevices.getUserMedia({video:{facingMode:switching?{exact:next}:{ideal:next},width:{ideal:1280},height:{ideal:1280}},audio:false});
      if(request!==cameraRequest.current){opened.getTracks().forEach(t=>t.stop());return;}
      stream.current=opened;
      const actual=opened.getVideoTracks()[0]?.getSettings().facingMode;
      setFacing(actual==="user"||actual==="environment"?actual:next);
      if(!switching)setZoom(1);
      setCamera("on");
    }
    catch(e){if(request!==cameraRequest.current)return;
      const name=e instanceof DOMException?e.name:"";
      if(switching&&(name==="NotFoundError"||name==="OverconstrainedError")){
        await startCamera(facing);
        if(cameraRequest.current===request+1)setError("The other camera is unavailable.");
        return;
      }
      stopCamera();
      setError(name==="NotAllowedError"?"Camera access was not allowed. Allow the camera in your browser's site settings, or choose a photo instead.":name==="NotFoundError"||name==="OverconstrainedError"?"No camera was found on this device. Choose a photo instead.":name==="NotReadableError"?"The camera is in use by another app. Close it and try again.":"The camera could not start. Choose a photo instead.");}
  }
  useEffect(()=>{if(camera==="on"&&video.current&&stream.current){video.current.srcObject=stream.current;void video.current.play().catch(()=>undefined);}},[camera]);
  useEffect(()=>()=>{cameraRequest.current++;stream.current?.getTracks().forEach(t=>t.stop());},[]);
  async function capture(){
    const v=video.current;if(!v||!v.videoWidth||!v.videoHeight)return;
    const c=document.createElement("canvas");c.width=CAMERA_WIDTH;c.height=CAMERA_HEIGHT;
    const scale=Math.max(c.width/v.videoWidth,c.height/v.videoHeight)*zoom;
    const width=v.videoWidth*scale,height=v.videoHeight*scale;
    const context=c.getContext("2d")!;
    if(facing==="user"){context.translate(c.width,0);context.scale(-1,1);}
    context.drawImage(v,(c.width-width)/2,(c.height-height)/2,width,height);
    stopCamera();
    const blob=await encode(c,"image/jpeg",.92).catch(()=>null);
    if(blob)await showNewPhoto(new File([blob],"camera.jpg",{type:"image/jpeg"}));else setError("The camera photo could not be used. Try again.");
  }
  const photo=photos.find(p=>p.id===current),shown=results[Math.min(index,results.length-1)],shownPhoto=photos.find(p=>p.id===shown?.photoId);
  const [booth,setBooth]=useState(false);
  const mine=results.filter(r=>r.photoId===current),label=!mine.length?"Try on me":mine.some(r=>r.revision===revision)?"Try on again":"Try on again with new design";
  const showingModel=camera==="off"&&(preview==="model"||(!photo&&!shown));
  const showingResult=camera==="off"&&preview==="result"&&!busy&&!!shown;
  return <>
    <div className="design-tryon-preview" ref={previewRef}>
    {camera!=="off"?<div className="design-tryon-camera-frame" style={{aspectRatio:`${CAMERA_WIDTH} / ${CAMERA_HEIGHT}`}}>
      {camera==="starting"?<div className="dt-loading"><Spinner label="Starting camera"/></div>:<video ref={video} playsInline muted aria-label="Camera preview" style={{transform:`scale(${facing==="user"?-zoom:zoom}, ${zoom})`}}/>}
    </div>:showingResult&&shown?<figure className="design-tryon-result">
      <div className="design-tryon-stage"><img src={showOriginal&&shownPhoto?shownPhoto.url:shown.url} alt={showOriginal?"Your original photo":"AI preview of you wearing the design"}/>
        {results.length>1&&<><button type="button" className="design-tryon-nav is-prev" aria-label="Previous preview" disabled={index<=0} onClick={()=>{setIndex(index-1);setShowOriginal(false);}}><Icon name="prev" /></button>
          <button type="button" className="design-tryon-nav is-next" aria-label="Next preview" disabled={index>=results.length-1} onClick={()=>{setIndex(index+1);setShowOriginal(false);}}><Icon name="next" /></button></>}
        <span className={`design-tryon-badge${shown.revision===revision?"":" is-old"}`}>{shown.revision===revision?"Current design":"Earlier design"}</span>
        <a className="dt-icon-btn design-tryon-save" href={showOriginal&&shownPhoto?shownPhoto.url:shown.url} download={showOriginal?"my-photo.jpg":`try-on-preview-${Math.min(index,results.length-1)+1}.${shown.ext}`} aria-label={showOriginal?"Download your photo":"Download this preview"} title={showOriginal?"Download your photo":"Download this preview"}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg></a></div>
      <figcaption><span>{Math.min(index,results.length-1)+1} / {results.length}</span><button type="button" className="dt-link" onClick={()=>setShowOriginal(v=>!v)}>{showOriginal?"Show preview":"Show original"}</button><Info align="end">AI preview for illustration only; not a size, fit or colour guarantee.</Info></figcaption>
    </figure>:!showingModel&&photo?<div className="design-tryon-stage design-tryon-original">
        <img src={photo.url} alt="Your photo"/>
        <a className="dt-icon-btn design-tryon-save" href={photo.url} download="my-photo.jpg" aria-label="Download your photo">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg>
        </a>
      </div>:modelPreview}
    </div>
    {modelChoices(showingModel,()=>{stopCamera();setPreview("model");revealPreview();})}
    <section className="design-tryon design-tryon-controls" aria-label="Try on with your photo">
      <h3 className="dt-heading">Try on with your photo<Info align="end" label="About your photo">Optional. Your photos and previews stay in this page only: they are not saved to your account, the design or the order, and they disappear when you leave or reload this page.</Info></h3>
    {camera!=="off"?<>
      {camera==="on"&&<div key="camera-zoom" className="design-tryon-sources">
        <label className="design-tryon-zoom">Zoom <input type="range" min={1} max={3} step={0.1} value={zoom} onChange={e=>setZoom(e.target.valueAsNumber)}/><span>{zoom.toFixed(1)}×</span></label>
        <button type="button" className="dt-btn design-tryon-switch" onClick={()=>void startCamera(facing==="user"?"environment":"user",true)}>{facing==="user"?"Use back camera":"Use front camera"}</button>
      </div>}
      <div className="design-tryon-sources"><button type="button" className="dt-btn dt-primary" disabled={camera!=="on"} onClick={()=>void capture()}>Take photo</button><button type="button" className="dt-btn" onClick={stopCamera}>Cancel</button></div>
    </>:<>
      <div key="photo-sources" className="design-tryon-sources"><label className="dt-btn design-tryon-pick">{photos.length?"Add photo":"Choose a photo"}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={photos.length>=MAX_PHOTOS} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void showNewPhoto(f);}}/></label>
        <button type="button" className="dt-btn" disabled={photos.length>=MAX_PHOTOS} onClick={()=>void startCamera()}>Use camera</button></div>
      <p className="design-tryon-formats">PNG, JPEG or WebP · up to 10 MB · {photos.length}/{MAX_PHOTOS} photos</p>
    {photo&&<label className={`design-tryon-consent${photo.consent?" is-checked":""}`}><input type="checkbox" checked={photo.consent} disabled={busy} onChange={e=>setConsent(photo.id,e.target.checked)}/>
      {photo.consent?<span>I agree to AI try-on</span>:<span>I am the person in this photo, or I have their permission. I agree that this photo and my design are sent to Dony&apos;s AI providers (n8n, then OpenAI) to create previews. Those providers may keep the data for a limited time under their own policies. Each try-on uses Dony&apos;s AI credit.</span>}</label>}
    {photo&&<div className="design-actions">{busy?<><span className="design-tryon-wait"><Spinner small label="Creating preview"/>Creating your preview. Please wait a moment.</span><button type="button" className="dt-btn" title="The provider may still finish and bill the request." onClick={cancel}>Cancel</button></>
      :<><button type="button" className="dt-btn dt-primary" disabled={!photo.consent} onClick={()=>{setShowOriginal(false);setPreview("result");revealPreview();void generate(garment,revision);}}>{label}</button>
      {shown&&!showingResult&&<button type="button" className="dt-btn" onClick={()=>{setShowOriginal(false);setPreview("result");revealPreview();}}>View previews</button>}
      {showingResult&&!showOriginal&&<button type="button" className="dt-btn booth-button" aria-haspopup="dialog" onClick={()=>setBooth(true)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M15 5H9L7 8H3v12h18v-9"/><circle cx="12" cy="13.5" r="3.5"/><path d="m19 2 1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="currentColor"/></svg>Booth Moments
      </button>}</>}</div>}
    </>}
    {booth&&shown&&!showOriginal&&<BoothMoments key={shown.id} preview={shown.url} onClose={()=>setBooth(false)}/>}
    {error&&<p role="alert">{error}</p>}
    </section>
    {photos.length>0&&<section className="design-tryon-gallery" aria-label="Your photos">
      <h3>Your photos</h3>
      <div className="design-tryon-photos" role="list">{photos.map((p,i)=><div key={p.id} role="listitem" className="design-tryon-thumb">
        <button type="button" aria-pressed={!showingModel&&camera==="off"&&p.id===(showingResult?shown?.photoId:current)} aria-label={`Use photo ${i+1}`} onClick={()=>{stopCamera();choose(p.id);setPreview("photo");revealPreview();}}><img src={p.url} alt=""/></button>
        <button type="button" className="dt-thumb-x" aria-label={`Remove photo ${i+1}`} onClick={()=>removePhoto(p.id)}><Icon name="close" /></button>
      </div>)}</div>
    </section>}
  </>;
}
