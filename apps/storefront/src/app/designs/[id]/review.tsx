"use client";
import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import {Breadcrumbs} from "../../breadcrumbs";
import {useEffect,useState} from "react";
type Version={design_version_id:string;version:number;source:string;review_state:string;change_note:string|null};
type Design={design_id:string;product_version_id:string;current_version:number;source:string;review_state:string;configuration:{placements:{asset_id:string;side:string}[]}};
export function DesignReview({id}:{id:string}){
 const [design,setDesign]=useState<Design|null>(null),[versions,setVersions]=useState<Version[]>([]),[error,setError]=useState(""),[busy,setBusy]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const c=new AbortController();fetch(`/api/designs/${id}`,{cache:"no-store",signal:c.signal}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(b.error?.message??"Design is unavailable.");setDesign(b.design);setVersions(b.versions);}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[id,attempt]);
 async function approve(){if(!design||!await confirmDialog(`Approve this design?`))return;setBusy(true);setError("");try{const r=await fetch(`/api/designs/${id}/review`,{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":crypto.randomUUID()},body:JSON.stringify({action:"approve",expected_version:design.current_version})}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Approval failed.");setAttempt(n=>n+1);}catch(e){setError(e instanceof Error?e.message:"Approval failed.");}finally{setBusy(false);}}
 const label=(state:string)=>state.replace(/([a-z])([A-Z])/g,"$1 $2");
 if(!design)return <main className="design-page dr-page"><Breadcrumbs trail={[["My designs","/designs"],["Design details"]]}/>{error?<div role="alert" className="design-alert"><p>{error}</p><button onClick={()=>setAttempt(n=>n+1)}>Reload</button></div>:<p role="status">Loading design…</p>}</main>;
 const current=versions.find(v=>v.version===design.current_version),placements=design.configuration.placements;
 const img=(a:string)=>`/api/designs/${id}/versions/${current?.design_version_id??""}/images/${a}`;
 const undecided=design.source==="DonyTechnicalAdjustment"&&design.review_state==="SharedForReview";
 return <main className="design-page dr-page"><Breadcrumbs trail={[["My designs","/designs"],["Design details"]]}/>
  {error&&<div role="alert" className="design-alert"><p>{error}</p><button onClick={()=>setAttempt(n=>n+1)}>Reload</button></div>}
  <div className="dr-main">
   <section className="dr-card dr-hero"><div className="dr-gallery"><div className="dr-preview">{placements[0]?<a href={img(placements[0].asset_id)} target="_blank" rel="noreferrer"><img src={img(placements[0].asset_id)} alt={`${placements[0].side} artwork`}/></a>:<p>No artwork.</p>}</div></div>
    <div className="dr-summary"><span className={`dr-pill is-${design.review_state.toLowerCase()}`}>{label(design.review_state)}</span><h1>Your design</h1><p className="dr-meta">{design.source==="CustomerProvidedImport"?"Your supplied artwork":design.source==="DonyTechnicalAdjustment"?"Dony technical adjustment":label(design.source)}</p>
     {undecided&&<><button className="dr-btn dr-primary" disabled={busy} onClick={()=>void approve()}>✓ Approve this design</button></>}
     <p className="dr-info">{design.source==="CustomerProvidedImport"?"This is your supplied artwork. Dony recorded that this version is unchanged.":undecided?(current?.change_note??"Review Dony’s technical adjustment, then approve it. To change something, contact our staff."):"No action is needed from you right now."}</p></div></section>
  </div>
 </main>;}
