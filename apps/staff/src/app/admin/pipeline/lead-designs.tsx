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

const STATE:Record<string,string>={Draft:"Draft",SharedForReview:"Shared for review",Approved:"Approved",Superseded:"Superseded"};
type Files=Record<string,{mockup:string|null;assets:string[]}>;
/** Same version cards as the design workspace; the images come from the workspace read, which applies the lead scope. */
function DesignVersions({design}:{design:LeadDesign}){
 const[files,setFiles]=useState<Files>({}),id=design.design_id,count=design.versions.length;
 useEffect(()=>{const c=new AbortController();
  fetch(`/api/consultant/design-workspace?design_id=${id}`,{cache:"no-store",signal:c.signal}).then(r=>r.ok?r.json():null).then(b=>setFiles(Object.fromEntries((b?.versions??[]).map((v:{design_version_id:string;mockup_asset_id?:string|null;assets?:{asset_id:string}[]})=>[v.design_version_id,{mockup:v.mockup_asset_id??null,assets:(v.assets??[]).map(a=>a.asset_id)}])))).catch(()=>{});
  return()=>c.abort();},[id,count]);
 const src=(asset:string)=>`/api/consultant/design-workspace/${id}/images/${asset}`;
 return <div className="case-versions">{[...design.versions].sort((a,z)=>z.version-a.version).map((v,i)=>{const f=files[v.design_version_id],fresh=v.feedback.length>0&&!v.replies.length&&v.review_state!=="Approved";
  return <details className={`design-version-item${fresh?" has-new":""}`} data-state={v.review_state} key={v.design_version_id} open={i===0}>
   <summary><h3>Version {v.version}</h3><span className="dw-pill">{STATE[v.review_state]??v.review_state}</span>{v.feedback.length>0&&<span className="dw-feedback-tag">Customer asked for changes</span>}{fresh&&<i className="dw-dot" role="img" aria-label="New feedback"/>}</summary>
   <p className="lead-designs-meta"><span>{SOURCE[v.source]??v.source}</span> · <time>{when(v.created_at)}</time>{v.original_channel?` · via ${v.original_channel}`:""}</p>
   {v.change_note&&<p>{v.change_note}</p>}
   {f&&<div className="design-version-files">{f.mockup&&<figure><img loading="lazy" alt="Customer preview" src={src(f.mockup)}/><figcaption>Customer preview</figcaption></figure>}{f.assets.map(a=><figure key={a}><img loading="lazy" alt="Print file" src={src(a)}/><figcaption>Print file</figcaption></figure>)}</div>}
   {v.feedback.map((x,j)=><div key={j}><h4>Customer revision request</h4><p>{x.change_request_text}{x.preferred_colour?` · colour: ${x.preferred_colour}`:""}</p></div>)}
   {v.replies.map((r,j)=><div className="dw-reply" key={j}><b>{r.author_name??"Dony"}</b><p>{r.reply_text}</p></div>)}
  </details>;})}</div>;
}

export function LeadDesigns({lead,designs,requests,requestCard,linkable,busy,command}:{lead:ReadinessLead;designs:LeadDesign[];requests:LeadRequest[];requestCard:(r:LeadRequest)=>ReactNode;linkable:{design_id:string;name:string|null;current_version:number;status:string}[];busy:boolean;command:Command}){
 const[link,setLink]=useState(""),[reason,setReason]=useState(lead.technical_adjustment_reason??"");
 const base={consultation_id:lead.consultation_id,expected_version:Number(lead.version)},closed=lead.pipeline_stage.startsWith("CLOSED_");
 const items=CHECKLIST[lead.customer_model??"BusinessBuyer"]??CHECKLIST.BusinessBuyer,checked=lead.design_checklist??{};
 const inScope=designs.filter(d=>d.design_scope==="InScope"),ready=lead.design_readiness==="ReadyForQuotation";
 const missing=[!inScope.length&&"no design is In scope",inScope.some(d=>!d.orderable)&&"an In scope design is not approved/orderable yet",lead.technical_adjustment_required&&"technical adjustment is required",items.some(([k])=>!checked[k])&&"the checklist is incomplete",!["DESIGN_CONSULTATION","PROPOSAL_QUOTATION"].includes(lead.pipeline_stage)&&"the lead is not in Design & Spec Alignment yet"].filter(Boolean);
 // One block per request (newest first): product, what the customer asked, then the versions. Designs with no request follow.
 const groups:{request:LeadRequest|null;items:LeadDesign[]}[]=[...requests.map(r=>({request:r,items:designs.filter(d=>d.request_id===r.request_id)})),
  ...designs.filter(d=>!requests.some(r=>r.request_id===d.request_id)).map(d=>({request:null,items:[d]}))];
 return <section className="lead-designs" aria-label="Designs">
  {!designs.length&&!requests.length&&<p>No design linked yet. {!closed&&<a href={workspaceHref(`/consultant/design-workspace/new?lead=${lead.consultation_id}`)}>Start design workspace</a>}</p>}
  <ol className="lead-designs-list">{groups.map(({request:r,items:ds})=><li key={r?.request_id??ds[0].design_id}>
   <section className="case-sec"><h3>Product</h3>
    {!ds.length&&<div className="case-design"><header><b>{r?.product_name}</b></header></div>}
    {ds.map(d=><div key={d.design_id} className={`case-design${d.design_scope==="Dropped"?" is-dropped":""}`}>
     <header><b>{d.name??r?.product_name??"Design"}</b> <span className="pipeline-badge">{d.design_scope==="InScope"?"In scope":"Dropped"}</span> <span className="pipeline-badge">{d.status} · V{d.shared_version??d.current_version}</span>
      {d.orderable?<span className="pipeline-badge is-ready">Orderable</span>:<span className="pipeline-badge">Not orderable</span>}</header>
     <p className="lead-designs-meta"><a className="case-open" href={workspaceHref(`/consultant/design-workspace/${d.design_id}`)}>Open design workspace</a>
      {!closed&&(d.design_scope==="InScope"?<button type="button" className="pipeline-link" disabled={busy} onClick={()=>void command({...base,action:"drop_design",design_id:d.design_id})}>Mark as dropped</button>
       :<button type="button" className="pipeline-link" disabled={busy} onClick={()=>void command({...base,action:"restore_design",design_id:d.design_id})}>Restore to scope</button>)}</p>
    </div>)}
    {r?.estimated_quantity?<p className="case-sec-fact"><span>Expected quantity</span> <b>{r.estimated_quantity}</b></p>:null}
   </section>
   {r&&<section className="case-sec"><h3>Customer's request</h3>{requestCard(r)}</section>}
   <section className="case-sec"><h3>Design versions</h3>
    {!ds.some(d=>d.versions.length)&&<p className="case-sec-empty">No design versions yet.</p>}
    {ds.map(d=>d.versions.length>0&&(d.design_scope==="InScope"?<DesignVersions key={d.design_id} design={d}/>:<details key={d.design_id} className="case-history"><summary><span>Version history</span> ({d.versions.length})</summary><DesignVersions design={d}/></details>))}
   </section>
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
