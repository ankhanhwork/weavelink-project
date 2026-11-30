"use client";
import {useState} from "react";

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

export function LeadDesigns({lead,designs,linkable,busy,command}:{lead:ReadinessLead;designs:LeadDesign[];linkable:{design_id:string;name:string|null;current_version:number;status:string}[];busy:boolean;command:Command}){
 const[link,setLink]=useState(""),[reason,setReason]=useState(lead.technical_adjustment_reason??""),[open,setOpen]=useState<Record<string,boolean>>({});
 const base={consultation_id:lead.consultation_id,expected_version:Number(lead.version)},closed=lead.pipeline_stage.startsWith("CLOSED_");
 const items=CHECKLIST[lead.customer_model??"BusinessBuyer"]??CHECKLIST.BusinessBuyer,checked=lead.design_checklist??{};
 const inScope=designs.filter(d=>d.design_scope==="InScope"),ready=lead.design_readiness==="ReadyForQuotation";
 const missing=[!inScope.length&&"no design is In scope",inScope.some(d=>!d.orderable)&&"an In scope design is not approved/orderable yet",lead.technical_adjustment_required&&"technical adjustment is required",items.some(([k])=>!checked[k])&&"the checklist is incomplete",!["DESIGN_CONSULTATION","PROPOSAL_QUOTATION"].includes(lead.pipeline_stage)&&"the lead is not in Design & Spec Alignment yet"].filter(Boolean);
 return <section className="lead-designs" aria-labelledby="design-summary-title">
  <h3 id="design-summary-title">Design Consultation Summary</h3>
  <p><b>Design readiness:</b> <span className={`pipeline-badge${ready?" is-ready":""}`}>{ready?"Ready for quotation":"Not ready"}</span>{ready&&lead.ready_marked_at&&<small> · marked by {lead.ready_marked_by_name} {when(lead.ready_marked_at)}</small>} · <b>Designs in scope:</b> {inScope.length} of {designs.length}</p>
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
  <h3>Designs ({designs.length})</h3>
  {!designs.length&&<p>No design linked yet. {!closed&&<a href={workspaceHref(`/consultant/design-workspace/new?lead=${lead.consultation_id}`)}>Start design workspace</a>}</p>}
  <ol className="lead-designs-list">{designs.map(d=><li key={d.design_id} className={d.design_scope==="Dropped"?"is-dropped":""}>
   <header><b>{d.name??"Design"} · {d.design_id.slice(0,8)}</b> <span className="pipeline-badge">{d.design_scope==="InScope"?"In scope":"Dropped"}</span> <span className="pipeline-badge">{d.status} · V{d.current_version}{d.shared_version?` · shared V${d.shared_version}`:""}</span>
    {d.orderable?<span className="pipeline-badge is-ready">Orderable</span>:<span className="pipeline-badge">Not orderable</span>}</header>
   <p className="lead-designs-meta">{d.request_id?`From design request ${d.request_id.slice(0,8)}`:"No design request"} · <a href={workspaceHref(`/consultant/design-workspace/${d.design_id}`)}>Open workspace</a>
    {!closed&&(d.design_scope==="InScope"?<> · <button type="button" className="pipeline-link" disabled={busy} onClick={()=>void command({...base,action:"drop_design",design_id:d.design_id})}>Mark as dropped</button></>
     :<> · <button type="button" className="pipeline-link" disabled={busy} onClick={()=>void command({...base,action:"restore_design",design_id:d.design_id})}>Restore to scope</button></>)}</p>
   {(d.design_scope==="InScope"||open[d.design_id])?<ol className="pipeline-timeline">{d.versions.map(v=><li key={v.design_version_id}>
     <b>V{v.version}</b> · {SOURCE[v.source]??v.source} · <span className="pipeline-badge">{v.review_state}</span> · <time>{when(v.created_at)}</time>{v.original_channel?` · via ${v.original_channel}`:""}{v.change_note&&<p>{v.change_note}</p>}
     {v.feedback.map((f,i)=><p key={i} className="lead-designs-feedback"><b>Customer feedback ({when(f.created_at)}):</b> {f.change_request_text}{f.preferred_colour?` · colour: ${f.preferred_colour}`:""}</p>)}
     {v.replies.map((r,i)=><p key={i} className="lead-designs-reply"><b>{r.author_name??"Staff"} replied ({when(r.created_at)}):</b> {r.reply_text}</p>)}</li>)}</ol>
    :<button type="button" className="pipeline-link" onClick={()=>setOpen(x=>({...x,[d.design_id]:true}))}>Show history ({d.versions.length} versions)</button>}
  </li>)}</ol>
  {!closed&&linkable.length>0&&<form className="pipeline-edit" onSubmit={e=>{e.preventDefault();void command({...base,action:"link_design",design_id:link}).then(ok=>{if(ok)setLink("");});}}>
   <label>Link a customer design (e.g. saved in S20)<select value={link} onChange={e=>setLink(e.target.value)}><option value="">Choose design</option>{linkable.map(d=><option key={d.design_id} value={d.design_id}>{d.name??"Design"} · V{d.current_version} · {d.status} · {d.design_id.slice(0,8)}</option>)}</select></label>
   <div className="pipeline-dialog-actions"><button disabled={busy||!link}>Link design</button></div></form>}
 </section>;
}
