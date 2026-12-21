"use client";
import {useState,type ReactNode} from "react";
import {stateLabel,type LeadRequest} from "./lead-requests";
import {DesignWorkspace} from "../../consultant/design-workspace/workspace";

// S27 §3.11 (staff plan 1.6): Design Consultation Summary and Design Discussion. MFG-05 owns designs, versions and feedback;
// this view reads them and writes only CRM facts (design scope, checklist, technical flag, readiness).
export type LeadDesign={design_id:string;design_scope:"InScope"|"Dropped";name:string|null;status:string;current_version:number;shared_version:number|null;request_id:string|null;orderable:boolean;
 versions:{design_version_id:string;version:number;source:string;review_state:string;change_note:string|null;original_channel:string|null;created_at:string;
  feedback:{decision:string;change_request_text:string;preferred_colour:string|null;created_at:string}[];replies:{reply_text:string;created_at:string;author_name:string|null}[]}[]};
export type ReadinessLead={consultation_id:string;version:number;customer_model:string|null;pipeline_stage:string;design_readiness?:string|null;design_checklist?:Record<string,boolean>;
 technical_adjustment_required?:boolean;technical_adjustment_reason?:string|null;ready_marked_at?:string|null;ready_marked_by_name?:string|null};
type Command=(b:Record<string,unknown>)=>Promise<boolean>;

const when=(t:string)=>new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});

/** Workspace links carry the validated way back to this exact lead (S27 §5: back preserves the open lead). */
export function workspaceHref(path:string){
 if(typeof window==="undefined")return path;
 return `${path}${path.includes("?")?"&":"?"}return=${encodeURIComponent(location.pathname+location.search)}`;
}

export function LeadDesigns({lead,designs,requests,requestCard,complexity,busy,command,editable,empty}:{lead:ReadinessLead;designs:LeadDesign[];requests:LeadRequest[];requestCard:(r:LeadRequest)=>ReactNode;complexity:(r:LeadRequest)=>ReactNode;busy:boolean;command:Command;editable:boolean;empty:string}){
 const[showAll,setShowAll]=useState(false),[picked,setPicked]=useState<string|null>(null),[old,setOld]=useState(false);
 const base={consultation_id:lead.consultation_id,expected_version:Number(lead.version)},closed=lead.pipeline_stage.startsWith("CLOSED_");
 // One row per design of a request; a request with no design yet is a row of its own.
 type Row={key:string;design:LeadDesign|null;request:LeadRequest};
 const rows=requests.flatMap((r):Row[]=>{const made=designs.filter(d=>d.request_id===r.request_id);return made.length?made.map(d=>({key:d.design_id,design:d,request:r})):[{key:r.request_id,design:null,request:r}];});
 // Cancelled and rejected requests stay out of the way; whatever waits on someone comes first.
 const gone=(x:Row)=>["Cancelled","Rejected"].includes(x.request.state);
 const rank=(x:Row)=>x.request.state==="Delivered"||gone(x)?1:0;
 const sorted=rows.filter(x=>old||!gone(x)||rows.length===1).sort((a,b)=>rank(a)-rank(b)||b.request.created_at.localeCompare(a.request.created_at));
 const visible=showAll?sorted:sorted.slice(0,8),hidden=rows.length>1?rows.filter(gone).length:0;
 const open=picked??(rows.length===1?rows[0]!.key:"");
 const row=({key,design:d,request:r}:Row)=>{const on=open===key;return <li key={key} className={on?"is-open":undefined}>
  <div className="cd-drow" onClick={e=>{if(!(e.target as HTMLElement).closest("select,dialog,button"))setPicked(on?"":key);}}>
   <button type="button" className="cd-open" aria-expanded={on} onClick={()=>setPicked(on?"":key)}>{`YC-${r.request_id.slice(0,8).toUpperCase()}`}</button><span>{r.product_name}</span>{complexity(r)}<span>{d?`V${d.current_version}`:"—"}</span>
   <time>{new Date(r.created_at).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</time>
   <span className="pipeline-badge">{d?.design_scope==="Dropped"?"Dropped":stateLabel[r.state]??r.state}</span></div>
  {on&&<div className="cd-design-body">
   {requestCard(r)}
   {d&&!closed&&editable&&(!d.orderable||d.design_scope!=="InScope")&&<p className="cd-line"><span>{d.design_scope==="InScope"?"Not approved yet, so it blocks the quotation.":"Left out of the quotation."}</span>
    <button type="button" className="cd-more" disabled={busy} onClick={()=>void command({...base,action:d.design_scope==="InScope"?"drop_design":"restore_design",design_id:d.design_id})}>{d.design_scope==="InScope"?"Leave out of the quotation":"Include again"}</button></p>}
   {d?<DesignWorkspace key={d.design_id} embedded initial={{design_id:d.design_id}}/>
     :["Assigned","InProgress"].includes(r.state)&&!closed&&<DesignWorkspace key={r.request_id} embedded initial={{lead_id:lead.consultation_id,request_id:r.request_id}}/>}
  </div>}</li>;};
 if(!rows.length)return <p className="cd-block cd-empty">{empty}</p>;
 return <section className="cd-block" aria-label="Design service">
  <h3>Design requests <span>{rows.length}</span></h3>
  <div className="cd-drow is-head" aria-hidden="true"><span>Request</span><span>Product</span><span>Complexity</span><span>Version</span><span>Sent</span><span>Status</span></div>
  <ul className="cd-designs">{visible.map(row)}</ul>
  <p className="cd-line">
   {sorted.length>8&&<button type="button" className="cd-more" onClick={()=>setShowAll(v=>!v)}>{showAll?"Show fewer rows":`Show all ${sorted.length} rows`}</button>}
   {hidden>0&&<button type="button" className="cd-more" onClick={()=>setOld(v=>!v)}>{old?"Hide cancelled requests":`Show cancelled requests (${hidden})`}</button>}</p>
 </section>;
}
