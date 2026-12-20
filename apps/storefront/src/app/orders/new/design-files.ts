"use client";
import {useEffect,useRef,useState} from "react";
import {captureGarment,type CaptureInput} from "../../../lib/design-preview/capture";
import type {OrderImage} from "@weavelink/auth/order-parts";

export type ProductFiles={design_files?:{front:OrderImage|null;back:OrderImage|null;logos:OrderImage[];others?:OrderImage[]};capture?:CaptureInput};
/** Files the Customer swapped on the order form, by slot: front, back, logo0, logo1… */
type Replaced=Record<string,OrderImage>;
const own=(id:string):OrderImage=>({id,url:`/api/designs/images/${id}`});
function restore(draft?:Record<string,any>|null){const out:Replaced={},names:string[]=draft?.replaced_files??[];
  for(const slot of ["front","back"])if(names.includes(slot)&&draft?.[`${slot}_asset_id`])out[slot]=own(draft[`${slot}_asset_id`]);
  if(names.includes("logo"))(draft?.logo_asset_ids as string[]??[]).forEach((id,i)=>{out[`logo${i}`]=own(id);});
  return out;}

async function images(body:unknown){const r=await fetch("/api/designs/images",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}),b=await r.json();if(!r.ok)throw new Error("The design images could not be saved. Please try again.");return b;}

// The garment is captured when the form opens (so the Customer sees what goes into the order) and uploaded once, on "Get quote".
export function useDesignFiles({design_files,capture}:ProductFiles,draft?:Record<string,any>|null){
  const [replaced,setReplaced]=useState<Replaced>(()=>restore(draft)),[replacing,setReplacing]=useState(false),[replaceError,setReplaceError]=useState("");
  async function put(blobs:Blob[],types:string[]){
    const {uploads}=await images({action:"start",files:blobs.map((b,i)=>({mime:types[i],size:b.size}))});
    for(const [i,u] of (uploads as {url:string}[]).entries()){const r=await fetch(u.url,{method:"PUT",headers:{"Content-Type":types[i],"x-upsert":"false"},body:blobs[i]});if(!r.ok)throw new Error("The design images could not be uploaded. Please try again.");}
    const ids=(uploads as {id:string}[]).map(u=>u.id);
    await images({action:"finish",files:ids,tickets:(uploads as {ticket:string}[]).map(u=>u.ticket)});
    return ids;
  }
  async function replace(slot:string,file?:File){
    if(!file)return;setReplaceError("");
    if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>10485760){setReplaceError("Use PNG, JPEG or WebP up to 10 MiB.");return;}
    setReplacing(true);
    try{const [id]=await put([file],[file.type]);setReplaced(old=>({...old,[slot]:{id,url:URL.createObjectURL(file)}}));}
    catch(e){setReplaceError(e instanceof Error?e.message:"The design images could not be saved. Please try again.");}
    finally{setReplacing(false);}
  }
  const [shots,setShots]=useState<{blobs:Blob[];urls:string[]}|null>(null),[error,setError]=useState(""),[attempt,setAttempt]=useState(0),uploaded=useRef<string[]|null>(null);
  useEffect(()=>{
    if(!capture)return;
    let active=true,urls:string[]=[];setError("");
    captureGarment(capture).then(blobs=>{if(!active)return;urls=blobs.map(b=>URL.createObjectURL(b));uploaded.current=null;setShots({blobs,urls});}).catch(()=>{if(active)setError("The garment images could not be created.");});
    return()=>{active=false;urls.forEach(URL.revokeObjectURL);};
  },[capture,attempt]);
  async function upload(){
    if(capture&&!shots)throw new Error("The garment images are not ready yet. Please try again in a moment.");
    if(capture&&!uploaded.current)uploaded.current=await put(shots!.blobs,["image/png","image/png"]);
    const front=replaced.front?.id??uploaded.current?.[0],back=replaced.back?.id??uploaded.current?.[1];
    const names=[...new Set(Object.keys(replaced).map(k=>k.startsWith("logo")?"logo":k))];
    return {...(front?{front_asset_id:front}:{}),...(back?{back_asset_id:back}:{}),
      ...(names.includes("logo")?{logo_asset_ids:files.logos.map(l=>l.id!)}:{}),...(names.length?{replaced_files:names}:{})};
  }
  const files={front:replaced.front??design_files?.front??(shots?{url:shots.urls[0]}:null),back:replaced.back??design_files?.back??(shots?{url:shots.urls[1]}:null),logos:(design_files?.logos??[]).map((l,i)=>replaced[`logo${i}`]??l),others:design_files?.others??[]};
  return {files,upload,replace,replacing,replaceError,error,retry:()=>setAttempt(n=>n+1),creating:!!capture&&!shots&&!error};
}
