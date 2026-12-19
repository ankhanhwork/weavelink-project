"use client";
import {Spinner} from "./spinner";
import {Info} from "./info";
import {useEffect,useRef,useState} from "react";
import {removeSolidBackground,segmentationLayout,applySubjectMask} from "../../../../../../packages/domain/design/background";
type Method="SubjectSegmentation"|"SolidBackgroundRemoval";
const encode=(surface:HTMLCanvasElement)=>new Promise<Blob>((resolve,reject)=>surface.toBlob(b=>b?resolve(b):reject(new Error("PNG encoding failed")),"image/png"));
function canvas(width:number,height:number){const surface=document.createElement("canvas");surface.width=width;surface.height=height;const context=surface.getContext("2d");if(!context)throw new Error("Canvas is unavailable.");return {surface,context};}

export function BackgroundDialog({url,onApply,onClose}:{url:string;onApply:(blob:Blob,method:Method)=>void;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),[method,setMethod]=useState<Method>("SubjectSegmentation"),[tolerance,setTolerance]=useState(35),[result,setResult]=useState<{blob:Blob;method:Method}|null>(null),[preview,setPreview]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[fallback,setFallback]=useState(false);
  const request=useRef<AbortController|null>(null);
  useEffect(()=>{const element=dialog.current;element?.showModal();return()=>{request.current?.abort();element?.close();};},[]);
  useEffect(()=>{if(!result){setPreview("");return;}const value=URL.createObjectURL(result.blob);setPreview(value);return()=>URL.revokeObjectURL(value);},[result]);
  async function subject(image:ImageBitmap,signal:AbortSignal){
    // The provider sees a padded copy; only its alpha is applied to the original full-resolution pixels.
    const layout=segmentationLayout(image.width,image.height),padded=canvas(layout.width,layout.height);
    padded.context.drawImage(image,layout.left,layout.top,layout.innerWidth,layout.innerHeight);
    const prepared=await encode(padded.surface);
    if(prepared.size>4194304)throw new Error("This artwork is too detailed to send. Use Solid background.");
    const response=await fetch("/api/designs/segment",{method:"POST",headers:{"Content-Type":"image/png"},body:prepared,cache:"no-store",signal});
    if(!response.ok){const body=await response.json().catch(()=>null);throw Object.assign(new Error(body?.error?.message??"Subject segmentation failed. Your draft is unchanged."),{fallback:true});}
    const mask=await createImageBitmap(await response.blob());
    try{
      const original=canvas(image.width,image.height);original.context.drawImage(image,0,0);
      const scaled=canvas(image.width,image.height);scaled.context.drawImage(mask,layout.left,layout.top,layout.innerWidth,layout.innerHeight,0,0,image.width,image.height);
      const data=original.context.getImageData(0,0,image.width,image.height);
      data.data.set(applySubjectMask(data.data,scaled.context.getImageData(0,0,image.width,image.height).data));
      original.context.putImageData(data,0,0);return encode(original.surface);
    }finally{mask.close();}
  }
  async function solid(image:ImageBitmap){
    const {surface,context}=canvas(image.width,image.height);context.drawImage(image,0,0);
    const data=context.getImageData(0,0,image.width,image.height);
    data.data.set(removeSolidBackground(data.data,image.width,image.height,tolerance));context.putImageData(data,0,0);
    return encode(surface);
  }
  async function process(){
    request.current?.abort();const controller=new AbortController();request.current=controller;
    const chosen=method,timeout=setTimeout(()=>controller.abort(),chosen==="SubjectSegmentation"?110000:30000);
    setBusy(true);setError("");setFallback(false);setResult(null);
    try{
      const response=await fetch(url,{cache:"no-store",signal:controller.signal});if(!response.ok)throw new Error("Artwork is unavailable. Sign in and reopen it.");
      const blob=await response.blob();if(blob.size>10485760)throw new Error("Artwork exceeds 10 MiB.");
      const image=await createImageBitmap(blob);
      try{
        if(image.width*image.height>16000000)throw new Error("Artwork exceeds 16 million pixels.");
        const output=chosen==="SubjectSegmentation"?await subject(image,controller.signal):await solid(image);
        if(output.size>10485760)throw new Error("The processed PNG exceeds 10 MiB. Use a smaller artwork.");
        if(!controller.signal.aborted)setResult({blob:output,method:chosen});
      }finally{image.close();}
    }catch(e){if(!controller.signal.aborted){setError(e instanceof Error?e.message:"Background removal failed.");setFallback(chosen==="SubjectSegmentation");}}
    finally{clearTimeout(timeout);if(request.current===controller&&dialog.current?.open){setBusy(false);if(controller.signal.aborted)setError("Processing cancelled or timed out. Retry; your draft is unchanged.");}}
  }
  const subjectMode=method==="SubjectSegmentation";
  return <dialog ref={dialog} className="design-removal-dialog" aria-labelledby="removal-title" onCancel={e=>{e.preventDefault();onClose();}}>
    <h2 id="removal-title" className="dt-heading">Remove artwork background<Info align="end">Review the edges on the checkerboard. Apply changes pixels only; the position and size on the garment stay the same. Nothing is saved until you save the design.</Info></h2>
    <label>Method<select value={method} disabled={busy} onChange={e=>{setMethod(e.target.value as Method);setResult(null);setError("");setFallback(false);}}><option value="SubjectSegmentation">Subject segmentation (AI)</option><option value="SolidBackgroundRemoval">Solid background</option></select></label>
    <p className="design-note dt-heading">{subjectMode?"A reduced copy is sent to Dony's AI provider.":"Runs in this browser."}<Info align="start">{subjectMode?"A reduced copy of this artwork is sent to Dony's AI provider (OpenAI via n8n) only to find the background. Your original colours and details are kept; only transparency changes.":"Solid mode samples the top-left pixel and removes only matching border-connected pixels."}</Info></p>
    {!subjectMode&&<label>Tolerance (5–100)<input type="number" min={5} max={100} value={tolerance} disabled={busy} onChange={e=>{setTolerance(e.target.valueAsNumber);setResult(null);}}/></label>}
    <div className="design-removal-images"><figure><figcaption>Original</figcaption><img src={url} alt="Original artwork"/></figure><figure><figcaption>Transparent result</figcaption>{busy?<div className="dt-loading"><Spinner label="Removing background"/></div>:preview?<img src={preview} alt="Reviewed artwork with transparent background"/>:<p className="design-note">Press Remove background to see the result.</p>}</figure></div>
    {error&&<p role="alert">{error}</p>}
    {fallback&&<button type="button" onClick={()=>{setMethod("SolidBackgroundRemoval");setError("");setFallback(false);}}>Use Solid background instead</button>}
    <div className="design-actions"><button className="dt-btn" disabled={busy||(!subjectMode&&(!Number.isInteger(tolerance)||tolerance<5||tolerance>100))} onClick={()=>void process()}>Remove background</button><button className="dt-btn dt-primary" disabled={!result||busy} onClick={()=>result&&onApply(result.blob,result.method)}>Apply</button><button className="dt-btn" onClick={onClose}>Cancel</button></div>
  </dialog>;
}
