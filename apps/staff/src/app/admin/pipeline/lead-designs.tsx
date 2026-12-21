"use client";
import {useEffect,useState,type ReactNode} from "react";
import {stateLabel,type LeadRequest} from "./lead-requests";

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
const when=(t:string)=>new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});

const firstRows=8;
const sourceOf=(ds:LeadDesign[])=>ds.some(d=>d.versions.some(v=>v.source.startsWith("Dony")))?"dony":ds.length?"customer":"";
/** Workspace links carry the validated way back to this exact lead (S27 §5: back preserves the open lead). */
export function workspaceHref(path:string){
 if(typeof window==="undefined")return path;
 return `${path}${path.includes("?")?"&":"?"}return=${encodeURIComponent(location.pathname+location.search)}`;
}

export function LeadDesigns({oneRequest=false,lead,designs,requests,requestCard,linkable,busy,command}:{oneRequest?:boolean;lead:ReadinessLead;designs:LeadDesign[];requests:LeadRequest[];requestCard:(r:LeadRequest)=>ReactNode;linkable:{design_id:string;name:string|null;current_version:number;status:string}[];busy:boolean;command:Command}){
 const[link,setLink]=useState(""),[reason,setReason]=useState(lead.technical_adjustment_reason??""),[showAll,setShowAll]=useState(false),[source,setSource]=useState(""),[picked,setPicked]=useState("");
 const base={consultation_id:lead.consultation_id,expected_version:Number(lead.version)},closed=lead.pipeline_stage.startsWith("CLOSED_");
 const items=CHECKLIST[lead.customer_model??"BusinessBuyer"]??CHECKLIST.BusinessBuyer,checked=lead.design_checklist??{};
 const inScope=designs.filter(d=>d.design_scope==="InScope"),ready=lead.design_readiness==="ReadyForQuotation";
 const missing=[!inScope.length&&"no design is In scope",inScope.some(d=>!d.orderable)&&"an In scope design is not approved/orderable yet",lead.technical_adjustment_required&&"technical adjustment is required",items.some(([k])=>!checked[k])&&"the checklist is incomplete",!["DESIGN_CONSULTATION","PROPOSAL_QUOTATION"].includes(lead.pipeline_stage)&&"the lead is not in Design & Spec Alignment yet"].filter(Boolean);
 // All requests of the lead in one table (newest first); the picked row opens its block below. Designs with no request follow.
 const groups:{request:LeadRequest|null;items:LeadDesign[]}[]=[...requests.map(r=>({request:r,items:designs.filter(d=>d.request_id===r.request_id)})),
  ...designs.filter(d=>!requests.some(r=>r.request_id===d.request_id)).map(d=>({request:null,items:[d]}))];
 const merged=groups.length>1,matching=merged&&source?groups.filter(g=>sourceOf(g.items)===source):groups,rows=showAll?matching:matching.slice(0,firstRows);
 const keyOf=(g:{request:LeadRequest|null;items:LeadDesign[]})=>g.request?.request_id??g.items[0].design_id;
 const current=matching.find(g=>keyOf(g)===picked)??matching[0],shown=current?[current]:[];
 return <section className="lead-designs" aria-label="Designs">
  {!designs.length&&!requests.length&&<p>No design linked yet. {!closed&&<a href={workspaceHref(`/consultant/design-workspace/new?lead=${lead.consultation_id}`)}>Start design workspace</a>}</p>}
  {merged&&<div className="pr-head"><h3>Products &amp; Requests ({groups.length} items)</h3>
   <div className="pr-filter" role="group" aria-label="Design source">{([["","All"],["customer","Customer provided"],["dony","Dony support required"]] as const).map(([k,t])=><button key={k} type="button" aria-pressed={source===k} onClick={()=>{setSource(k);setShowAll(false);}}>{t}</button>)}</div></div>}
  {merged&&matching.length>0&&<div className="pr-table-wrap"><table className="pr-table">
   <thead><tr>{["#","Sent","Product","Qty","Source","Status"].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
   <tbody>{rows.map(g=>{const r=g.request,on=g===current,from=sourceOf(g.items),name=r?.product_name??g.items[0]?.name??"Design",no=groups.indexOf(g)+1;return <tr key={keyOf(g)} className={on?"is-picked":undefined} onClick={()=>setPicked(keyOf(g))}>
    <td>{no}</td><td>{r?new Date(r.created_at).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—"}</td>
    <td><button type="button" className="pipeline-link" aria-current={on||undefined} aria-label={`Item ${no}: ${name}`}>{name}</button></td><td>{r?.estimated_quantity??"—"}</td>
    <td>{from==="dony"?"Dony design":from?"Customer design":"—"}</td><td>{r?stateLabel[r.state]??r.state:"Design only"}</td></tr>;})}</tbody>
  </table></div>}
  {merged&&matching.length>firstRows&&<button type="button" className="pr-more" onClick={()=>setShowAll(v=>!v)}>{showAll?"Show fewer rows":`Show all ${matching.length} rows`}</button>}
  <ol className="lead-designs-list">{shown.map(({request:r,items:ds})=><li key={r?.request_id??ds[0].design_id}>
   {merged&&<span className="pr-index">#{groups.indexOf(current)+1}</span>}
   <section className="case-sec case-product"><h3>Product</h3>
    {!ds.length&&<div className="case-design"><header><b><span className="pd-label">Product:</span> {r?.product_name}</b>{r?.estimated_quantity?<span className="pd-qty">Qty: <b>{r.estimated_quantity}</b></span>:null}</header></div>}
    {ds.map(d=><div key={d.design_id} className={`case-design${d.design_scope==="Dropped"?" is-dropped":""}`}>
     <header><b><span className="pd-label">Product:</span> {d.name??r?.product_name??"Design"}</b> <span className="pipeline-badge">{d.design_scope==="InScope"?"In scope":"Dropped"}</span> {!oneRequest&&<span className="pipeline-badge">{d.status}</span>}
      {d.orderable?<span className="pipeline-badge is-ready">Orderable</span>:<span className="pipeline-badge">Not orderable</span>}{r?.estimated_quantity?<span className="pd-qty">Qty: <b>{r.estimated_quantity}</b></span>:null}</header>
     <p className="lead-designs-meta"><a className="case-open" href={workspaceHref(`/consultant/design-workspace/${d.design_id}`)}>View final design</a>
      {!closed&&(d.design_scope==="InScope"?<button type="button" className="pipeline-link" disabled={busy} onClick={()=>void command({...base,action:"drop_design",design_id:d.design_id})}>Mark as dropped</button>
       :<button type="button" className="pipeline-link" disabled={busy} onClick={()=>void command({...base,action:"restore_design",design_id:d.design_id})}>Restore to scope</button>)}</p>
    </div>)}
   </section>
   {r&&<section className="case-sec"><h3>Customer's request</h3>{requestCard(r)}</section>}
  </li>)}</ol>
  {merged&&!matching.length&&<p className="lead-requests-empty">No item matches this filter.</p>}
  {!["LEAD_IN","ASSIGNED","CONTACTED"].includes(lead.pipeline_stage)&&(designs.length>0||!requests.length)&&<details className="case-fold" open={lead.pipeline_stage==="DESIGN_CONSULTATION"}>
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
