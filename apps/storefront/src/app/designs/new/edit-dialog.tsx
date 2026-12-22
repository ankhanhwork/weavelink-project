"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {Spinner} from "./spinner";
import {Info} from "./info";
import {PaintCanvas,type Box} from "./paint-canvas";
import {canvas,copy,encode,loadArtwork,restorable} from "./artwork-ai";
type Tool="crop"|"box"|"erase"|"restore";
const TOOLS:[Tool,string,string][]=[["crop","Crop","Drag a box around the part to keep, then press Crop to this area."],["box","Erase an area","Drag a box over the part to remove."],["erase","Erase brush","Paint over the parts to remove."],["restore","Restore brush","Paint over erased parts to bring them back."]];
/** `work` is the edited picture, `base` the picture the Restore brush brings back, `box` the part of the opened artwork that is left. */
type State={work:HTMLCanvasElement;base:HTMLCanvasElement;box:Box};
const cropTo=(from:HTMLCanvasElement,b:Box)=>{const c=canvas(b.width,b.height);c.context.drawImage(from,-b.x,-b.y);return c.surface;};

/** Crop and erase by hand, in the browser only. `onApply` gets the part that is left as fractions of the opened artwork. */
export function EditDialog({url,originalUrl,onApply,onClose}:{url:string;originalUrl?:string;onApply:(blob:Blob,left:Box)=>void;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),[tool,setTool]=useState<Tool>("crop"),[size,setSize]=useState(28),[area,setArea]=useState<Box|null>(null),[error,setError]=useState("");
  const [state,setState]=useState<State|null>(null),[past,setPast]=useState<State[]>([]),full=useRef({width:1,height:1});
  useEffect(()=>{const element=dialog.current;element?.showModal();element?.querySelector<HTMLButtonElement>(".dt-chips button")?.focus();return()=>element?.close();},[]);
  useEffect(()=>{
    const c=new AbortController();
    void (async()=>{
      const work=await loadArtwork(url,c.signal),first=originalUrl?await loadArtwork(originalUrl,c.signal).catch(()=>null):null;
      if(c.signal.aborted)return;
      full.current={width:work.width,height:work.height};
      // The first upload can bring back earlier removals, unless the artwork was cropped or redrawn since.
      const base=copy(work),corner=work.getContext("2d")!.getImageData(0,0,1,1).data[3];
      if(first&&first.width===work.width&&first.height===work.height){const c=base.getContext("2d")!;c.globalCompositeOperation="destination-over";c.drawImage(corner?first:restorable(first),0,0);c.globalCompositeOperation="source-over";}
      setState({work,base,box:{x:0,y:0,width:work.width,height:work.height}});
    })().catch(e=>{if(!c.signal.aborted)setError(e instanceof Error?e.message:"Artwork is unavailable.");});
    return()=>c.abort();
  },[url,originalUrl]);
  const pattern=useMemo(()=>state?.base.getContext("2d")?.createPattern(state.base,"no-repeat")??null,[state?.base]);
  /** Keeps a copy for Undo; fewer steps for very large pictures so memory stays bounded. */
  function remember(){if(!state)return;const keep=Math.max(2,Math.min(20,Math.floor(40000000/(state.work.width*state.work.height))));setPast(p=>[...p,{...state,work:copy(state.work)}].slice(-keep));}
  function pick(next:Tool){setTool(next);setArea(null);setError("");}
  function select(b:Box,done:boolean){
    if(!state)return;
    if(tool==="crop"){setArea(done&&(b.width<8||b.height<8)?null:b);return;}
    if(!done){setArea(b);return;}
    setArea(null);if(!b.width||!b.height)return;
    remember();const work=copy(state.work);work.getContext("2d")!.clearRect(b.x,b.y,b.width,b.height);setState({...state,work});
  }
  function crop(){
    if(!state||!area)return;remember();
    setState({work:cropTo(state.work,area),base:cropTo(state.base,area),box:{x:state.box.x+area.x,y:state.box.y+area.y,width:area.width,height:area.height}});setArea(null);
  }
  async function apply(){
    if(!state)return;
    try{
      const d=state.work.getContext("2d")!.getImageData(0,0,state.work.width,state.work.height).data;let any=false;for(let i=3;i<d.length&&!any;i+=4)any=d[i]>0;
      if(!any)throw new Error("Nothing is left to print. Bring some of the artwork back first.");
      const blob=await encode(state.work);if(blob.size>10485760)throw new Error("The processed PNG exceeds 10 MiB. Use a smaller artwork.");
      const {width,height}=full.current,b=state.box;onApply(blob,{x:b.x/width,y:b.y/height,width:b.width/width,height:b.height/height});
    }catch(e){setError(e instanceof Error?e.message:"The edit failed. Your draft is unchanged.");}
  }
  const boxes=tool==="crop"||tool==="box";
  return <dialog ref={dialog} className="design-removal-dialog" aria-labelledby="edit-title" onCancel={e=>{e.preventDefault();onClose();}}>
    <h2 id="edit-title" className="dt-heading">Crop &amp; erase<Info align="start">Runs in this browser and uses no AI edits. The part you keep stays at the same place and size on the garment. Your original stays available through Restore original.</Info></h2>
    <div className="dt-chips" role="group" aria-label="Editing tool">{TOOLS.map(([value,label])=><button key={value} type="button" aria-pressed={tool===value} onClick={()=>pick(value)}>{label}</button>)}</div>
    <div className="design-brushes"><span>{TOOLS.find(t=>t[0]===tool)![2]}</span>{!boxes&&<label className="design-brush">Brush size<input type="range" min={6} max={80} value={size} onChange={e=>setSize(e.target.valueAsNumber)}/></label>}</div>
    <div className="design-removal-images design-edit-image"><figure>{state?<PaintCanvas picture={state.work} target={state.work} label="Artwork being edited" area={area} onSelect={boxes?select:undefined}
      brush={tool==="erase"?{size,style:"#000",erase:true}:tool==="restore"&&pattern?{size,style:pattern}:null} onStart={remember}/>:!error&&<div className="dt-loading"><Spinner label="Loading artwork"/></div>}</figure></div>
    <div className="design-brushes">{tool==="crop"&&<button type="button" className="dt-btn" disabled={!area} onClick={crop}>Crop to this area</button>}<button type="button" className="dt-btn" disabled={!past.length} onClick={()=>{setState(past[past.length-1]);setPast(past.slice(0,-1));setArea(null);setError("");}}>Undo</button></div>
    {error&&<p role="alert">{error}</p>}
    <div className="design-actions"><button type="button" className="dt-btn dt-primary" disabled={!past.length} onClick={()=>void apply()}>Apply</button><button type="button" className="dt-btn" onClick={onClose}>Cancel</button></div>
  </dialog>;
}
