"use client";
import {useEffect,useState,type ReactNode} from "react";
import type {LeadRequest} from "./lead-requests";

// S27 §3.11 (staff plan 1.6): Design Consultation Summary and Design Discussion. MFG-05 owns designs, versions and feedback;
// this view reads them and writes only CRM facts (design scope, checklist, technical flag, readiness).
export type LeadDesign={design_id:string;design_scope:"InScope"|"Dropped";name:string|null;status:string;current_version:number;shared_version:number|null;request_id:string|null;orderable:boolean;
 versions:{design_version_id:string;version:number;source:string;review_state:string;change_note:string|null;original_channel:string|null;created_at:string;
  feedback:{decision:string;change_request_text:string;preferred_colour:string|null;created_at:string}[];replies:{reply_text:string;created_at:string;author_name:string|null}[]}[]};
export type ReadinessLead={consultation_id:string;version:number;customer_model:string|null;pipeline_stage:string;design_readiness?:string|null;design_checklist?:Record<string,boolean>;
 technical_adjustment_required?:boolean;technical_adjustment_reason?:string|null;ready_marked_at?:string|null;ready_marked_by_name?:string|null};
type Command=(b:Record<string,unknown>)=>Promise<boolean>;

const CHECKLIST:Record<string,[string,string][]>={
 BusinessBuyer:[["garment_type","Garment type"],["colours","Colours"],["material","Material"],["logo_placement","Logo/artwork placement"],["size_mix","Size mix"],["spec_notes","Specification notes"]],
 ResellerShop:[["artwork_received","Artwork/tech pack received"],["fabric","Fabric"],["size_chart","Size chart"],["print_method","Printing/embroidery method"],["private_label","Private label / brand label"]]};
const SOURCE:Record<string,string>={CustomerUploaded:"Customer uploaded (S20)",CustomerProvidedImport:"Customer provided (imported)",DonyTechnicalAdjustment:"Dony technical adjustment",DonyDesign:"Dony design"};
const when=(t:string)=>new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});

/** Workspace links carry the validated way back to this exact lead (S27 §5: back preserves the open lead). */
export function workspaceHref(path:string){
 if(typeof window==="undefined")return path;
 return `${path}${path.includes("?")?"&":"?"}return=${encodeURIComponent(location.pathname+location.search)}`;
}

type Files=Record<string,{mockup:string|null;back:string|null;extras:string[];assets:string[]}>;
/** The final design only (owner decision 2026-12-19); the images come from the workspace read, which applies the lead scope. */
function FinalDesignFiles({design}:{design:LeadDesign}){
 const[files,setFiles]=useState<Files>({}),id=design.design_id,count=design.versions.length;
 useEffect(()=>{const c=new AbortController();
  fetch(`/api/consultant/design-workspace?design_id=${id}`,{cache:"no-store",signal:c.signal}).then(r=>r.ok?r.json():null).then(b=>setFiles(Object.fromEntries((b?.versions??[]).map((v:{design_version_id:string;mockup_asset_id?:string|null;back_asset_id?:string|null;extra_asset_ids?:string[];assets?:{asset_id:string}[]})=>[v.design_version_id,{mockup:v.mockup_asset_id??null,back:v.back_asset_id??null,extras:v.extra_asset_ids??[],assets:(v.assets??[]).map(a=>a.asset_id)}])))).catch(()=>{});
  return()=>c.abort();},[id,count]);
 const src=(asset:string)=>`/api/consultant/design-workspace/${id}/images/${asset}`;
 const final=[...design.versions].sort((a,z)=>z.version-a.version).find(v=>v.review_state==="Approved");
 if(!final)return null;
 const shown=files[final.design_version_id];
 return <><p className="lead-designs-meta"><span>{SOURCE[final.source]??final.source}</span> · <time>{when(final.created_at)}</time></p>
  {shown&&<div className="design-version-files">{shown.mockup&&<figure><img loading="lazy" alt="Front" src={src(shown.mockup)} onError={e=>e.currentTarget.parentElement!.classList.add("is-file")}/><figcaption>Front</figcaption></figure>}{shown.back&&<figure><img loading="lazy" alt="Back" src={src(shown.back)} onError={e=>e.currentTarget.parentElement!.classList.add("is-file")}/><figcaption>Back</figcaption></figure>}{shown.extras.map(a=><figure key={a}><img loading="lazy" alt="Other file" src={src(a)} onError={e=>e.currentTarget.parentElement!.classList.add("is-file")}/><figcaption>Other file</figcaption></figure>)}{shown.assets.map(a=><figure key={a}><img loading="lazy" alt="Print file" src={src(a)} onError={e=>e.currentTarget.parentElement!.classList.add("is-file")}/><figcaption>Print file</figcaption></figure>)}</div>}</>;
}

export function LeadDesigns({lead,designs,requests,requestCard,linkable,busy,command}:{lead:ReadinessLead;designs:LeadDesign[];requests:LeadRequest[];requestCard:(r:LeadRequest)=>ReactNode;linkable:{design_id:string;name:string|null;current_version:number;status:string}[];busy:boolean;command:Command}){
 const[link,setLink]=useState(""),[reason,setReason]=useState(lead.technical_adjustment_reason??"");
 const base={consultation_id:lead.consultation_id,expected_version:Number(lead.version)},closed=lead.pipeline_stage.startsWith("CLOSED_");
 const items=CHECKLIST[lead.customer_model??"BusinessBuyer"]??CHECKLIST.BusinessBuyer,checked=lead.design_checklist??{};
 const inScope=designs.filter(d=>d.design_scope==="InScope"),ready=lead.design_readiness==="ReadyForQuotation";
 const missing=[!inScope.length&&"no design is In scope",inScope.some(d=>!d.orderable)&&"an In scope design is not approved/orderable yet",lead.technical_adjustment_required&&"technical adjustment is required",items.some(([k])=>!checked[k])&&"the checklist is incomplete",!["DESIGN_CONSULTATION","PROPOSAL_QUOTATION"].includes(lead.pipeline_stage)&&"the lead is not in Design & Spec Alignment yet"].filter(Boolean);
 // One block per request (newest first): product, what the customer asked, then the final design. Designs with no request follow.
 const groups:{request:LeadRequest|null;items:LeadDesign[]}[]=[...requests.map(r=>({request:r,items:designs.filter(d=>d.request_id===r.request_id)})),
  ...designs.filter(d=>!requests.some(r=>r.request_id===d.request_id)).map(d=>({request:null,items:[d]}))];
 return <section className="lead-designs" aria-label="Designs">
  {!designs.length&&!requests.length&&<p>No design linked yet. {!closed&&<a href={workspaceHref(`/consultant/design-workspace/new?lead=${lead.consultation_id}`)}>Start design workspace</a>}</p>}
  <ol className="lead-designs-list">{groups.map(({request:r,items:ds})=><li key={r?.request_id??ds[0].design_id}>
   <section className="case-sec"><h3>Product</h3>
    {!ds.length&&<div className="case-design"><header><b>{r?.product_name}</b></header></div>}
    {ds.map(d=><div key={d.design_id} className={`case-design${d.design_scope==="Dropped"?" is-dropped":""}`}>
     <header><b>{d.name??r?.product_name??"Design"}</b> <span className="pipeline-badge">{d.design_scope==="InScope"?"In scope":"Dropped"}</span> <span className="pipeline-badge">{d.status}</span>
      {d.orderable?<span className="pipeline-badge is-ready">Orderable</span>:<span className="pipeline-badge">Not orderable</span>}</header>
     <p className="lead-designs-meta"><a className="case-open" href={workspaceHref(`/consultant/design-workspace/${d.design_id}`)}>View final design</a>
      {!closed&&(d.design_scope==="InScope"?<button type="button" className="pipeline-link" disabled={busy} onClick={()=>void command({...base,action:"drop_design",design_id:d.design_id})}>Mark as dropped</button>
       :<button type="button" className="pipeline-link" disabled={busy} onClick={()=>void command({...base,action:"restore_design",design_id:d.design_id})}>Restore to scope</button>)}</p>
    </div>)}
    {r?.estimated_quantity?<p className="case-sec-fact"><span>Expected quantity</span> <b>{r.estimated_quantity}</b></p>:null}
   </section>
   {r&&<section className="case-sec"><h3>Customer's request</h3>{requestCard(r)}</section>}
   {ds.some(d=>d.versions.some(v=>v.review_state==="Approved"))&&<section className="case-sec"><h3>Final design</h3>
    {ds.map(d=><FinalDesignFiles key={d.design_id} design={d}/>)}
   </section>}
  </li>)}</ol>
  {(designs.length>0||!requests.length)&&<details className="case-fold" open={lead.pipeline_stage==="DESIGN_CONSULTATION"}>
  <summary><span>Quotation checklist</span> ({items.filter(([k])=>checked[k]).length}/{items.length}) <span className={`pipeline-badge${ready?" is-ready":""}`}>{ready?"Ready for quotation":"Not ready"}</span></summary>
  <p>{ready&&lead.ready_marked_at&&<small>marked by {lead.ready_marked_by_name} {when(lead.ready_marked_at)} · </small>}<b>Designs in scope:</b> {inScope.length} / {designs.length}</p>
  {!closed&&<>
   <fieldset className="lead-designs-checklist"><legend>Checklist ({lead.customer_model==="ResellerShop"?"Reseller Shop":"Business Buyer"})</legend>
    {items.map(([k,label])=><label key={k} className="pipeline-check"><input type="checkbox" disabled={busy} checked={!!checked[k]} onChange={e=>void command({...base,action:"set_checklist",items:{[k]:e.target.checked}})}/> {label}</label>)}</fieldset>
   <form className="lead-designs-technical" onSubmit={e=>{e.preventDefault();void command({...base,action:"set_technical",required:!lead.technical_adjustment_required,reason:lead.technical_adjustment_required?"":reason});}}>
    <span>Technical adjustment: <b>{lead.technical_adjustment_required?"Required":"Not required"}</b>{lead.technical_adjustment_reason?` — ${lead.technical_adjustment_reason}`:""}</span>
    {!lead.technical_adjustment_required&&<label>Reason (optional)<input maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>}
    <button className="is-secondary" disabled={busy}>{lead.technical_adjustment_required?"Mark as not required":"Mark as required"}</button></form>
   <div className="pipeline-actions"><button type="button" disabled={busy||missing.length>0} onClick={()=>void command({...base,action:"mark_ready"})}>Mark ready for quotation</button>
    {missing.length>0&&<small className="pipeline-hint">Not available: {missing.join("; ")}.</small>}</div>
  </>}
  </details>}
  {!closed&&linkable.length>0&&<form className="pipeline-edit" onSubmit={e=>{e.preventDefault();void command({...base,action:"link_design",design_id:link}).then(ok=>{if(ok)setLink("");});}}>
   <label>Link a customer design (e.g. saved in S20)<select value={link} onChange={e=>setLink(e.target.value)}><option value="">Choose design</option>{linkable.map(d=><option key={d.design_id} value={d.design_id}>{d.name??"Design"} · V{d.current_version} · {d.status} · {d.design_id.slice(0,8)}</option>)}</select></label>
   <div className="pipeline-dialog-actions"><button disabled={busy||!link}>Link design</button></div></form>}
 </section>;
}
