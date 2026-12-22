"use client";
import {useEffect,useRef,useState} from "react";
import {Spinner} from "./spinner";
import {Info} from "./info";
import {redrawArtwork,canvas,encode,loadArtwork} from "./artwork-ai";
import {traceLogo} from "../../../lib/logo-vector";
import {mainColours,suggestColours,MAX_SVG,type Rgb} from "../../../../../../packages/domain/design/vector";
const WORK=1536,PRINT=3000;
/** Pixels to trace: always the same working size, so small images get smooth curves and large ones stay quick. */
function pixels(source:HTMLCanvasElement){
  const k=WORK/Math.max(source.width,source.height),c=canvas(Math.max(1,Math.round(source.width*k)),Math.max(1,Math.round(source.height*k)));
  c.context.imageSmoothingQuality="high";c.context.drawImage(source,0,0,c.surface.width,c.surface.height);return c.context.getImageData(0,0,c.surface.width,c.surface.height);
}
/** The PNG that goes on the garment, drawn from the vector at print resolution. */
async function print(svg:string,width:number,height:number){
  const k=PRINT/Math.max(width,height),c=canvas(Math.max(1,Math.round(width*k)),Math.max(1,Math.round(height*k))),image=new Image();
  image.width=c.surface.width;image.height=c.surface.height;image.src=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));
  try{await image.decode();c.context.drawImage(image,0,0,c.surface.width,c.surface.height);}finally{URL.revokeObjectURL(image.src);}
  return encode(c.surface);
}
export function VectorDialog({url,onApply,onClose}:{url:string;onApply:(png:Blob,svg:Blob)=>void;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),request=useRef<AbortController|null>(null);
  const [source,setSource]=useState<HTMLCanvasElement|null>(null),[redrawn,setRedrawn]=useState<HTMLCanvasElement|null>(null),[useAi,setUseAi]=useState(false);
  const [colours,setColours]=useState(0),[photo,setPhoto]=useState(false),[brand,setBrand]=useState<Rgb[]>([]),[result,setResult]=useState<{svg:string;width:number;height:number;preview:string}|null>(null);
  const [checked,setChecked]=useState(false),[busy,setBusy]=useState("Loading artwork"),[error,setError]=useState("");
  useEffect(()=>{const element=dialog.current;element?.showModal();return()=>{request.current?.abort();element?.close();};},[]);
  useEffect(()=>{const c=new AbortController();loadArtwork(url,c.signal).then(s=>{const p=pixels(s),best=suggestColours(p.data,p.width);setPhoto(best.photo);setBrand(mainColours(p.data,p.width,best.count).colours);setColours(best.count);setSource(s);}).catch(e=>{if(!c.signal.aborted){setBusy("");setError(e instanceof Error?e.message:"Artwork is unavailable.");}});return()=>c.abort();},[url]);
  const active=useAi?redrawn:source;
  useEffect(()=>{
    if(!active||!colours)return;
    setBusy("Drawing the vector");setError("");setChecked(false);setResult(null);
    // Let the spinner paint first: tracing holds the page for about a second.
    const timer=setTimeout(()=>{
      try{
        const image=pixels(active),svg=traceLogo(image,colours,useAi?brand:[]);
        if(svg.length>MAX_SVG)throw new Error("This image has too much detail for a vector logo. Choose fewer colours or a simpler image.");
        setResult({svg,width:image.width,height:image.height,preview:URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}))});
      }catch(e){setError(e instanceof Error?e.message:"The vector could not be drawn.");}
      setBusy("");
    },30);
    return()=>clearTimeout(timer);
  },[active,colours,useAi,brand]);
  useEffect(()=>{const value=result?.preview;return()=>{if(value)URL.revokeObjectURL(value);};},[result]);
  async function redraw(){
    if(!source)return;
    const controller=new AbortController();request.current=controller;const timeout=setTimeout(()=>controller.abort(),110000);
    setBusy("Redrawing with AI");setError("");
    try{
      const drawn=await redrawArtwork(source,controller.signal),p=pixels(drawn);
      setColours(suggestColours(p.data,p.width).count);setRedrawn(drawn);setUseAi(true);
    }catch(e){if(dialog.current?.open){setBusy("");setError(controller.signal.aborted?"The redraw timed out. Retry; your draft is unchanged.":e instanceof Error?e.message:"The redraw failed. Your draft is unchanged.");}}
    finally{clearTimeout(timeout);}
  }
  async function apply(){
    if(!result)return;setBusy("Preparing the print file");
    try{const png=await print(result.svg,result.width,result.height);if(png.size>10485760)throw new Error("The print file is too large. Choose fewer colours.");onApply(png,new Blob([result.svg],{type:"image/svg+xml"}));}
    catch(e){setBusy("");setError(e instanceof Error?e.message:"The print file could not be prepared.");}
  }
  return <dialog ref={dialog} className="design-removal-dialog" aria-labelledby="vector-title" onCancel={e=>{e.preventDefault();onClose();}}>
    <h2 id="vector-title" className="dt-heading">Turn into a vector logo<Info align="start">A vector logo stays sharp at any print size. It suits logos, text and flat drawings. Your original stays available through Restore original, and Dony receives the SVG file with your design.</Info></h2>
    {photo&&<p className="design-note dt-warn" role="status">This looks like a photo. A vector turns it into flat patches of colour, and AI cannot bring back real detail. For a sharp photo print, use a larger image or make it smaller on the garment.</p>}
    <div className="design-brushes"><div className="dt-chips" role="group" aria-label="Version to use"><button type="button" aria-pressed={!useAi} disabled={!!busy} onClick={()=>setUseAi(false)}>From my image</button><button type="button" aria-pressed={useAi} disabled={!!busy||!source} onClick={()=>redrawn?setUseAi(true):void redraw()}>Redraw with AI</button></div>
      <label className="design-brush">Colours<select value={colours||""} disabled={!!busy||!colours} onChange={e=>setColours(Number(e.target.value))}>{[1,2,3,4,5,6,7,8].map(n=><option key={n}>{n}</option>)}</select></label>
      {useAi&&redrawn&&<button type="button" className="dt-btn" disabled={!!busy} onClick={()=>void redraw()}>Redraw again</button>}</div>
    <p className="design-note dt-heading">{useAi?"Drawn by AI, without the background.":"Blurry image? Redraw with AI cleans the edges and uses 1 of your 10 AI edits a day."}<Info align="start">A reduced copy of this artwork is sent to Dony&apos;s AI provider (OpenAI via n8n) only when you choose Redraw with AI. From my image runs in this browser and does not use an AI edit.</Info></p>
    <div className="design-removal-images"><figure><figcaption>Original</figcaption><img src={url} alt="Original artwork"/></figure><figure><figcaption>Vector logo</figcaption>{busy?<div className="dt-loading"><Spinner label={busy}/></div>:result&&<img src={result.preview} alt="Artwork as a vector logo"/>}</figure></div>
    {result&&!busy&&<label className="dt-check"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>I compared the letters, shapes and colours with my original.</label>}
    {error&&<p role="alert">{error}</p>}
    <div className="design-actions"><button type="button" className="dt-btn dt-primary" disabled={!result||!!busy||!checked} onClick={()=>void apply()}>Apply</button><button type="button" className="dt-btn" onClick={onClose}>Cancel</button></div>
  </dialog>;
}
