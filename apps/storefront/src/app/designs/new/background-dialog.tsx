"use client";
import {useEffect,useRef,useState} from "react";
import {removeSolidBackground} from "../../../../../../packages/domain/design/background";
export function BackgroundDialog({url,onApply,onClose}:{url:string;onApply:(blob:Blob)=>void;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),[tolerance,setTolerance]=useState(35),[result,setResult]=useState<Blob|null>(null),[preview,setPreview]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const request=useRef<AbortController|null>(null);
  useEffect(()=>{const element=dialog.current;element?.showModal();return()=>{request.current?.abort();element?.close();};},[]);
  useEffect(()=>{if(!result){setPreview("");return;}const value=URL.createObjectURL(result);setPreview(value);return()=>URL.revokeObjectURL(value);},[result]);
  async function process(){
    request.current?.abort();const controller=new AbortController();request.current=controller;
    const timeout=setTimeout(()=>controller.abort(),30000);
    setBusy(true);setError("");setResult(null);
    try{
      const response=await fetch(url,{cache:"no-store",signal:controller.signal});if(!response.ok)throw new Error("Artwork is unavailable. Sign in and reopen it.");
      const blob=await response.blob();if(blob.size>10485760)throw new Error("Artwork exceeds 10 MiB.");
      const image=await createImageBitmap(blob);
      try{
        if(image.width*image.height>16000000)throw new Error("Artwork exceeds 16 million pixels.");
        const surface=document.createElement("canvas");surface.width=image.width;surface.height=image.height;
        const context=surface.getContext("2d");if(!context)throw new Error("Canvas is unavailable.");context.drawImage(image,0,0);
        const data=context.getImageData(0,0,image.width,image.height);
        data.data.set(removeSolidBackground(data.data,image.width,image.height,tolerance));context.putImageData(data,0,0);
        const output=await new Promise<Blob>((resolve,reject)=>surface.toBlob(b=>b?resolve(b):reject(new Error("PNG encoding failed")),"image/png"));
        if(output.size>10485760)throw new Error("The processed PNG exceeds 10 MiB. Use a smaller artwork.");
        if(!controller.signal.aborted)setResult(output);
      }finally{image.close();}
    }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Background removal failed.");}finally{clearTimeout(timeout);if(request.current===controller&&dialog.current?.open){setBusy(false);if(controller.signal.aborted)setError("Processing cancelled or timed out. Retry; your draft is unchanged.");}}
  }
  return <dialog ref={dialog} className="design-removal-dialog" aria-labelledby="removal-title" onCancel={e=>{e.preventDefault();onClose();}}><h2 id="removal-title">Remove artwork background</h2><p>Solid mode samples the top-left pixel and removes only matching border-connected pixels. Subject segmentation needs a provider and is unavailable.</p><label>Tolerance (5–100)<input type="number" min={5} max={100} value={tolerance} disabled={busy} onChange={e=>{setTolerance(e.target.valueAsNumber);setResult(null);}}/></label><div className="design-removal-images"><figure><figcaption>Original</figcaption><img src={url} alt="Original artwork"/></figure><figure><figcaption>Transparent result</figcaption>{preview?<img src={preview} alt="Reviewed artwork with transparent background"/>:<p>{busy?"Processing…":"Process to review the result."}</p>}</figure></div>{error&&<p role="alert">{error}</p>}<p role="status">{busy?"Processing in this browser. No design is saved.":"Apply changes pixels only. Physical placement stays the same."}</p><div className="design-actions"><button disabled={busy||!Number.isInteger(tolerance)||tolerance<5||tolerance>100} onClick={()=>void process()}>Remove background</button><button disabled={!result||busy} onClick={()=>result&&onApply(result)}>Apply</button><button onClick={onClose}>Cancel</button></div></dialog>;
}
