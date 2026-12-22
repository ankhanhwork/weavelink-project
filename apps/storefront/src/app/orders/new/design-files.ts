"use client";
import {useEffect,useRef,useState} from "react";
import {captureGarment,type CaptureInput} from "../../../lib/design-preview/capture";
import type {OrderImage} from "@weavelink/auth/order-parts";

export type ProductFiles={design_files?:{front:OrderImage|null;back:OrderImage|null;left?:OrderImage|null;right?:OrderImage|null;logos:OrderImage[];others?:OrderImage[]};capture?:CaptureInput};
async function images(body:unknown){const r=await fetch("/api/designs/images",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}),b=await r.json();if(!r.ok)throw new Error("The design images could not be saved. Please try again.");return b;}

// The garment is captured when the form opens (so the Customer sees what goes into the order) and uploaded once, on "Get quote".
export function useDesignFiles({design_files,capture}:ProductFiles){
  async function put(blobs:Blob[],types:string[]){
    const {uploads}=await images({action:"start",files:blobs.map((b,i)=>({mime:types[i],size:b.size}))});
    for(const [i,u] of (uploads as {url:string}[]).entries()){const r=await fetch(u.url,{method:"PUT",headers:{"Content-Type":types[i],"x-upsert":"false"},body:blobs[i]});if(!r.ok)throw new Error("The design images could not be uploaded. Please try again.");}
    const ids=(uploads as {id:string}[]).map(u=>u.id);
    await images({action:"finish",files:ids,tickets:(uploads as {ticket:string}[]).map(u=>u.ticket)});
    return ids;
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
    if(capture&&!uploaded.current)uploaded.current=await put(shots!.blobs,shots!.blobs.map(()=>"image/png"));
    const [front,back,left,right]=uploaded.current??[];
    return {...(front?{front_asset_id:front}:{}),...(back?{back_asset_id:back}:{}),...(left?{left_asset_id:left}:{}),...(right?{right_asset_id:right}:{})};
  }
  const files={front:design_files?.front??(shots?{url:shots.urls[0]}:null),back:design_files?.back??(shots?{url:shots.urls[1]}:null),...(shots?.urls[2]?{left:{url:shots.urls[2]},right:{url:shots.urls[3]}}:{}),logos:design_files?.logos??[],others:design_files?.others??[]};
  return {files,upload,error,retry:()=>setAttempt(n=>n+1),creating:!!capture&&!shots&&!error};
}
