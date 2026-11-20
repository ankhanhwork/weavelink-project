"use client";
import {useEffect,useRef,useState} from "react";
import type {FormEvent} from "react";
import {artworkMime} from "../../../../../../packages/domain/design/image-type";
async function call(url:string,init?:RequestInit){const r=await fetch(url,{...init,cache:"no-store"}),b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message}${Object.entries(b.error.field_errors??{}).map(([field,message])=>` · ${field}: ${message}`).join("")} · ${b.error.request_id}`);return b;}
export function RequestForm({productId}:{productId:string}){
  const [name,setName]=useState(""),[requirements,setRequirements]=useState(""),[files,setFiles]=useState<File[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const staged=useRef<{id:string;ticket:string}[]|null>(null),mutation=useRef<{payload:string;key:string}|null>(null);
  useEffect(()=>{const c=new AbortController();call(`/api/designs/workspace?product_id=${productId}`,{signal:c.signal}).then(b=>setName(b.rules.name)).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[productId]);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(busy)return;
    const selectedDeadline=String(new FormData(e.currentTarget).get("requested_deadline")??"");
    setBusy(true);setError("");
    try{
      if(files.length&&!staged.current){
        const descriptors=[];for(const f of files){const mime=artworkMime(new Uint8Array(await f.slice(0,12).arrayBuffer()));if(!mime||!f.size||f.size>10485760)throw new Error("Use PNG/JPEG/WebP up to 10 MiB per reference.");descriptors.push({mime,size:f.size});}
        const {uploads}=await call("/api/designs/images",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"start",files:descriptors})});
        for(const [i,u] of uploads.entries()){const r=await fetch(u.url,{method:"PUT",headers:{"Content-Type":descriptors[i].mime,"x-upsert":"false"},body:files[i]});if(!r.ok)throw new Error("Reference upload failed. Retry submission; your requirements are preserved.");}
        staged.current=uploads.map((u:{id:string;ticket:string})=>({id:u.id,ticket:u.ticket}));
      }
      const payload=JSON.stringify({product_id:productId,requirements,requested_deadline:selectedDeadline||null,attachment_ids:(staged.current??[]).map(u=>u.id),upload_tickets:(staged.current??[]).map(u=>u.ticket)});
      if(mutation.current?.payload!==payload)mutation.current={payload,key:crypto.randomUUID()};
      const b=await call("/api/design-requests",{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":mutation.current.key},body:payload});window.location.assign(b.target_route);
    }catch(e){const message=e instanceof Error?e.message:"Request could not be submitted.";setError(message);if(message.startsWith("INVALID_UPLOAD:")){staged.current=null;mutation.current=null;}}finally{setBusy(false);}
  }
  return <main className="design-page"><nav className="catalog-breadcrumb" aria-label="Breadcrumb"><a href={`/products/${productId}`}>Back to product</a><span aria-hidden="true">/</span><span>Design service</span></nav><p className="detail-kicker">DESIGN SUPPORT</p><h1>Request a design</h1><p>Share requirements for a made-to-order Dony garment.</p>
    <div className="design-request-layout"><form className="design-panel design-request-form" onSubmit={submit}>
      <h2>1. Selected garment</h2><p aria-live="polite">{name||"Loading Published product…"}</p>
      <label>2. Requirements<textarea required maxLength={10000} rows={7} disabled={busy} value={requirements} onChange={e=>setRequirements(e.target.value)} aria-describedby="requirements-count"/></label><small id="requirements-count">{[...requirements.trim()].length} / 5000 · minimum 20 characters</small>
      <label>3. Requested deadline (optional)<input type="date" name="requested_deadline" disabled={busy}/></label><p className="design-note">At least three calendar days ahead in Vietnam. This is a request, not a commitment.</p>
      <label>4. Reference images (optional)<input type="file" multiple accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const next=Array.from(e.target.files??[]);if(next.length>5){setError("Choose up to five reference images.");return;}setFiles(next);staged.current=null;mutation.current=null;}}/></label><p className="design-note">PNG, JPEG, WebP · up to five files, 10 MiB each. References are checked before submission and never become an approved design automatically.</p>
      <ul>{files.map((f,i)=><li key={`${i}-${f.name}`}>{f.name}</li>)}</ul>
      {error&&<p role="alert" className="design-alert">{error}</p>}<div className="design-actions"><a href={`/products/${productId}`} onClick={e=>{if(requirements&&!window.confirm("Discard this unsubmitted request?"))e.preventDefault();}}>Cancel</a><button disabled={busy||!name} type="submit">{busy?"Submitting…":"Submit request"}</button></div>
    </form><aside className="design-panel"><h2>How it works</h2><ol><li>Submit your requirements and optional references.</li><li>Dony reviews the request after customer classification.</li><li>Simple work is free. A Complex fee requires your explicit acceptance and is collected only with an eventual eligible order.</li></ol><p>No payment or staff assignment is created at submission.</p><h3>Service boundaries</h3><p>Creative design is available for Business Buyers. Reseller Shops provide their own artwork for validation or substantial rework. Ordinary production adjustments do not need a service request.</p><p>Requests await Admin triage while the CRM classification and assignment module is unavailable.</p></aside></div>
  </main>;
}
