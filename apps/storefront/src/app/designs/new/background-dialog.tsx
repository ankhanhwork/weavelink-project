"use client";
import {Spinner} from "./spinner";
import {Info} from "./info";
import {PaintCanvas} from "./paint-canvas";
import {canvas,copy,cutArtwork,encode,loadStart,restorable} from "./artwork-ai";
import {useEffect,useMemo,useRef,useState} from "react";
import {removeSolidBackground} from "../../../../../../packages/domain/design/background";
type Method="SubjectSegmentation"|"SolidBackgroundRemoval";
type Mode="auto"|"describe"|"paint"|"solid";
const MODES:[Mode,string][]=[["auto","Automatic (AI)"],["describe","Describe it (AI)"],["paint","Paint over it (AI)"],["solid","Solid background"]];

export function BackgroundDialog({url,originalUrl,onApply,onClose}:{url:string;originalUrl?:string;onApply:(blob:Blob,method:Method)=>void;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),[mode,setMode]=useState<Mode>("auto"),[tolerance,setTolerance]=useState(35),[keep,setKeep]=useState(""),[size,setSize]=useState(28);
  const [source,setSource]=useState<HTMLCanvasElement|null>(null),[marks,setMarks]=useState<HTMLCanvasElement|null>(null),[painted,setPainted]=useState(false);
  // `cut` is the untouched result, `edited` the copy the Keep and Erase brushes work on.
  const [result,setResult]=useState<{cut:HTMLCanvasElement;edited:HTMLCanvasElement;method:Method}|null>(null),[touched,setTouched]=useState(false),[touch,setTouch]=useState<"keep"|"erase"|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[fallback,setFallback]=useState(false);
  const request=useRef<AbortController|null>(null);
  useEffect(()=>{const element=dialog.current;element?.showModal();return()=>{request.current?.abort();element?.close();};},[]);
  useEffect(()=>{const c=new AbortController();loadStart(url,originalUrl,c.signal).then(s=>{setSource(s);setMarks(canvas(s.width,s.height).surface);}).catch(e=>{if(!c.signal.aborted)setError(e instanceof Error?e.message:"Artwork is unavailable.");});return()=>c.abort();},[url,originalUrl]);
  // Painting with the original picture brings back exactly its own pixels.
  const original=useMemo(()=>{const from=source&&restorable(source);return from?.getContext("2d")?.createPattern(from,"no-repeat")??null;},[source]);
  const ai=mode!=="solid",ready=!!source&&(mode!=="describe"||!!keep.trim())&&(mode!=="paint"||painted)&&(ai||(Number.isInteger(tolerance)&&tolerance>=5&&tolerance<=100));
  function reset(next?:Mode){if(next)setMode(next);setResult(null);setTouch(null);setTouched(false);setError("");setFallback(false);}
  async function process(){
    if(!source)return;
    request.current?.abort();const controller=new AbortController();request.current=controller;
    const timeout=setTimeout(()=>controller.abort(),110000);
    reset();setBusy(true);
    try{
      let cut:HTMLCanvasElement;
      if(ai)cut=await cutArtwork(source,controller.signal,{keep:mode==="describe"?keep.trim():undefined,marks:mode==="paint"?marks:null});
      else{const {width,height}=source,out=canvas(width,height),data=source.getContext("2d")!.getImageData(0,0,width,height);data.data.set(removeSolidBackground(data.data,width,height,tolerance));out.context.putImageData(data,0,0);cut=out.surface;}
      if(!controller.signal.aborted)setResult({cut,edited:copy(cut),method:ai?"SubjectSegmentation":"SolidBackgroundRemoval"});
    }catch(e){if(!controller.signal.aborted){setError(e instanceof Error?e.message:"Background removal failed.");setFallback(ai);}}
    finally{clearTimeout(timeout);if(request.current===controller&&dialog.current?.open){setBusy(false);if(controller.signal.aborted)setError("Processing cancelled or timed out. Retry; your draft is unchanged.");}}
  }
  async function apply(){
    if(!result)return;
    try{const blob=await encode(result.edited);if(blob.size>10485760)throw new Error("The processed PNG exceeds 10 MiB. Use a smaller artwork.");onApply(blob,result.method);}
    catch(e){setError(e instanceof Error?e.message:"Background removal failed.");}
  }
  const brushSize=<label className="design-brush">Brush size<input type="range" min={6} max={80} value={size} onChange={e=>setSize(e.target.valueAsNumber)}/></label>;
  return <dialog ref={dialog} className="design-removal-dialog" aria-labelledby="removal-title" onCancel={e=>{e.preventDefault();onClose();}}>
    <h2 id="removal-title" className="dt-heading">Remove artwork background<Info align="end">Review the edges on the checkerboard. Apply changes pixels only; the position and size on the garment stay the same. Nothing is saved until you save the design.</Info></h2>
    <div className="dt-chips" role="group" aria-label="How to choose the part to keep">{MODES.map(([value,label])=><button key={value} type="button" aria-pressed={mode===value} disabled={busy} onClick={()=>reset(value)}>{label}</button>)}</div>
    <p className="design-note dt-heading">{ai?"A reduced copy is sent to Dony's AI provider. Uses 1 of your 10 AI edits a day.":"Runs in this browser."}<Info align="start">{ai?"A reduced copy of this artwork is sent to Dony's AI provider (OpenAI via n8n) only to find the background. Your original colours and details are kept; only transparency changes.":"Solid mode samples the top-left pixel and removes only matching border-connected pixels. It is not AI subject segmentation."}</Info></p>
    {mode==="describe"&&<label>What do you want to print?<textarea rows={2} maxLength={200} value={keep} disabled={busy} placeholder="For example: only the cat, without the text" onChange={e=>setKeep(e.target.value)}/></label>}
    {mode==="paint"&&<div className="design-brushes"><span>Paint over the part to keep. A rough shape is enough.</span>{brushSize}<button type="button" className="dt-btn" disabled={!painted||busy} onClick={()=>{marks?.getContext("2d")?.clearRect(0,0,marks.width,marks.height);setPainted(false);}}>Clear paint</button></div>}
    {mode==="solid"&&<label>Tolerance (5–100)<input type="number" min={5} max={100} value={tolerance} disabled={busy} onChange={e=>{setTolerance(e.target.valueAsNumber);reset();}}/></label>}
    <div className="design-removal-images"><figure><figcaption>Original</figcaption>{source&&marks?<PaintCanvas picture={source} target={mode==="paint"?marks:source} label="Original artwork" brush={mode==="paint"&&!busy?{size,style:"#ff00ff"}:null} onPaint={()=>setPainted(true)}/>:!error&&<div className="dt-loading"><Spinner label="Loading artwork"/></div>}</figure>
      <figure><figcaption>Transparent result</figcaption>{busy?<div className="dt-loading"><Spinner label="Removing background"/></div>:result?<PaintCanvas picture={result.edited} target={result.edited} label="Artwork with transparent background" brush={touch==="erase"?{size,style:"#000",erase:true}:touch==="keep"&&original?{size,style:original}:null} onPaint={()=>setTouched(true)}/>:<p className="design-note">Press Remove background to see the result.</p>}</figure></div>
    {result&&!busy&&<div className="design-brushes" role="group" aria-label="Touch up the result"><span>Touch up:</span><button type="button" className="dt-btn" aria-pressed={touch==="keep"} onClick={()=>setTouch(touch==="keep"?null:"keep")}>Bring back</button><button type="button" className="dt-btn" aria-pressed={touch==="erase"} onClick={()=>setTouch(touch==="erase"?null:"erase")}>Erase</button>{touch&&brushSize}<button type="button" className="dt-btn" disabled={!touched} onClick={()=>{setResult({...result,edited:copy(result.cut)});setTouched(false);}}>Undo touch-ups</button></div>}
    {error&&<p role="alert">{error}</p>}
    {fallback&&<button type="button" onClick={()=>reset("solid")}>Use Solid background instead</button>}
    <div className="design-actions"><button type="button" className="dt-btn" disabled={busy||!ready} onClick={()=>void process()}>Remove background</button><button type="button" className="dt-btn dt-primary" disabled={!result||busy} onClick={()=>void apply()}>Apply</button><button type="button" className="dt-btn" onClick={onClose}>Cancel</button></div>
  </dialog>;
}
