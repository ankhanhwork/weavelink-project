"use client";
import {useEffect,useRef,useState} from "react";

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

// S23 personal photo: session-only, consent per photo, one explicit request; nothing is saved, stored or downloaded.
export function PersonalTryOn({revision,garment}:{revision:number;garment:()=>Promise<Blob>}){
  const [photo,setPhoto]=useState<{blob:Blob;url:string}|null>(null),[consent,setConsent]=useState(false),[result,setResult]=useState<string|null>(null);
  const [showOriginal,setShowOriginal]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const job=useRef(0),controller=useRef<AbortController|null>(null),urls=useRef<string[]>([]);
  const keep=(blob:Blob)=>{const url=URL.createObjectURL(blob);urls.current.push(url);return url;};
  const invalidate=()=>{job.current++;controller.current?.abort();controller.current=null;setBusy(false);};
  // A design edit makes any pending or shown result stale.
  useEffect(()=>{invalidate();setResult(null);},[revision]);
  // Leaving the workspace destroys personal buffers.
  useEffect(()=>()=>{invalidate();for(const url of urls.current)URL.revokeObjectURL(url);},[]);
  async function choose(file:File|undefined){
    invalidate();setResult(null);setConsent(false);setError("");
    if(!file){setPhoto(null);return;}
    try{const blob=await preparePhoto(file);setPhoto({blob,url:keep(blob)});}catch(e){setPhoto(null);setError(e instanceof Error?e.message:"This photo could not be used.");}
  }
  async function run(){
    if(!photo||!consent)return;
    const id=++job.current,abort=new AbortController();controller.current=abort;setBusy(true);setError("");setResult(null);
    try{
      const response=await fetch("/api/designs/try-on",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",signal:abort.signal,
        body:JSON.stringify({consent:true,revision,person_base64:await toBase64(photo.blob),garment_base64:await toBase64(await garment())})});
      if(!response.ok){const body=await response.json().catch(()=>null);throw new Error(body?.error?.message??"Try-on failed. Your design is unchanged.");}
      const blob=await response.blob();
      if(id!==job.current||response.headers.get("X-Design-Revision")!==String(revision))return;
      setResult(keep(blob));setShowOriginal(false);
    }catch(e){if(id===job.current&&!abort.signal.aborted)setError(e instanceof Error?e.message:"Try-on failed. Your design is unchanged.");}
    finally{if(id===job.current){setBusy(false);controller.current=null;}}
  }
  return <section className="design-panel design-tryon" aria-label="Try on with your photo">
    <h3>Try on with your photo</h3>
    <p>Optional. Your photo stays in this page only: it is not saved to your account, the design or the order, and it disappears when you leave, reload or sign out.</p>
    <label>Your photo (PNG, JPEG or WebP, up to 10 MiB)<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>void choose(e.target.files?.[0])}/></label>
    {photo&&<div className="design-tryon-photo"><img src={photo.url} alt="Your photo, kept in this session only" width={96}/><button type="button" disabled={busy} onClick={()=>void choose(undefined)}>Remove photo</button></div>}
    {photo&&<label className="design-tryon-consent"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>{setConsent(e.target.checked);setResult(null);}}/>
      <span>I am the person in this photo, or I have their permission. I agree that this photo and my polo design are sent to Dony&apos;s AI providers (n8n, then OpenAI) to create one preview. Those providers may keep the data for a limited time under their own policies. Each try-on uses Dony&apos;s AI credit.</span></label>}
    <div className="design-actions"><button type="button" disabled={!photo||!consent||busy} onClick={()=>void run()}>{busy?"Creating preview…":"Try on me"}</button>{busy&&<button type="button" onClick={invalidate}>Cancel</button>}</div>
    {busy&&<p role="status">Creating your preview. This can take up to two minutes. Cancelling hides the result here; the provider may still finish and bill the request.</p>}
    {error&&<p role="alert">{error}</p>}
    {result&&photo&&<figure className="design-tryon-result"><img src={showOriginal?photo.url:result} alt={showOriginal?"Your original photo":"AI preview of you wearing the current design"}/>
      <figcaption>{showOriginal?"Original photo":"AI preview · illustration only, not a size, fit or colour guarantee"} <button type="button" onClick={()=>setShowOriginal(v=>!v)}>{showOriginal?"Show preview":"Show original"}</button></figcaption></figure>}
  </section>;
}
