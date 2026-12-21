"use client";
import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import {useCallback,useEffect,useRef,useState,type ReactNode} from "react";
import { useGlidingInk } from "../../ink-tabs";
import { LeadRequests, buyerLabel, type LeadRequest } from "./lead-requests";
import { contactTimes } from "../../../../../../packages/domain/design/request";
import { avatarColour, initials } from "../../../lib/pipeline-card";
import { LeadDesigns, workspaceHref, type LeadDesign } from "./lead-designs";

// S27 (Sales Admin) and S28 (Sales) share this screen: one pipeline, the server decides scope and permissions.
export type Lead={consultation_id:string;customer_id:string;full_name:string;email?:string;customer_model:string|null;pipeline_stage:string;owner_staff_id:string|null;owner_name?:string|null;version:number;
 requirement_summary?:string|null;product_interest?:string|null;estimated_quantity?:number|null;requested_deadline?:string|null;design_source?:string|null;design_readiness?:string|null;lost_reason?:string|null;lost_note?:string|null;
 created_at?:string;stage_entered_at?:string;design_checklist?:Record<string,boolean>;technical_adjustment_required?:boolean;technical_adjustment_reason?:string|null;ready_marked_at?:string|null;ready_marked_by_name?:string|null;last_activity_at?:string;request_count?:number;requests_awaiting_assessment?:number;requests_due_missing?:number;requests_overdue?:number};
export type Sales={user_id:string;full_name:string;email?:string;open_leads?:number};
type Detail={lead:Lead;design_requests:LeadRequest[];designs:LeadDesign[];linkable_designs:{design_id:string;name:string|null;current_version:number;status:string}[];notes:{note_id:string;body:string;pinned:boolean;created_at:string;author_name:string|null}[];
 reviews:{review_id:string;request_type:string;details:string;status:string;decision_note:string|null;created_at:string;decided_at:string|null;requester_name:string|null;decider_name:string|null}[];
 interactions:{interaction_id:string;occurred_at:string;channel:string;summary:string;author_name:string|null}[]};
export type Command=(b:Record<string,unknown>)=>Promise<boolean>;

const STAGE_LABEL:Record<string,string>={QUALIFIED:"Qualified",LEAD_IN:"Lead In",ASSIGNED:"Assigned",CONTACTED:"Contacted",DESIGN_CONSULTATION:"Design & Spec Alignment",PROPOSAL_QUOTATION:"Proposal / Quotation",SAMPLE_CONTRACT:"Sample & Contract",CLOSED_WON:"Closed Won",CLOSED_LOST:"Closed Lost"};
const NEXT:Record<string,string>={ASSIGNED:"CONTACTED",CONTACTED:"DESIGN_CONSULTATION",DESIGN_CONSULTATION:"PROPOSAL_QUOTATION"};
const REOPEN=["CONTACTED","DESIGN_CONSULTATION","PROPOSAL_QUOTATION"];
const LOST:Record<string,string>={PriceNotAccepted:"Price not accepted",BelowMOQ:"Below MOQ",DeadlineNotFeasible:"Deadline not feasible",ChoseAnotherSupplier:"Chose another supplier",NoResponse:"No response",RequirementsChanged:"Requirements changed",Duplicate:"Duplicate",Other:"Other"};
const closed=(s:string)=>s==="CLOSED_WON"||s==="CLOSED_LOST";
const modelLabel=(v:string|null|undefined)=>v==="BusinessBuyer"?"Business Buyer":v==="ResellerShop"?"Reseller Shop":v==="Individual"?"Individual (B2C)":"Unclassified";
const when=(t?:string|null)=>t?new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
const day=(t?:string|null)=>t?new Date(`${t.slice(0,10)}T00:00:00+07:00`).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
/** Expired session: sign in again and return to this exact board/lead (the login API validates return_to). */
const signIn=()=>location.assign(`/staff/login?return_to=${encodeURIComponent(location.pathname+location.search)}`);
/** Stages where Sales works the customer by hand (the later ones follow the order). */
const WORKING=["ASSIGNED","CONTACTED","DESIGN_CONSULTATION"];
/** The lead profile Design & Spec needs before Proposal: the summary is optional, the rest is required. */
const profileDone=(l:Lead)=>!!(l.product_interest&&l.estimated_quantity&&l.requested_deadline&&l.design_source);

/** Moves a lead may take from here; the server re-checks every gate (S27 TR-01..TR-09). */
function targets(l:Lead,admin:boolean){
 if(l.pipeline_stage==="LEAD_IN")return admin?["ASSIGNED","CLOSED_LOST"]:[];
 if(closed(l.pipeline_stage))return admin?REOPEN:[];
 return [NEXT[l.pipeline_stage],"CLOSED_LOST"].filter(Boolean);
}
/** S27 §3.10 stage path: name what is missing before the next move. */
function blocked(l:Lead){
 switch(l.pipeline_stage){
  case "ASSIGNED":return "To move to Contacted, log an interaction with the customer after the assignment.";
  case "CONTACTED":return "Next is Design & Spec Alignment, where the lead profile and the design route are completed.";
  case "DESIGN_CONSULTATION":return [!profileDone(l)&&"complete the lead profile (product interest, quantity, requested deadline) and the design route",l.design_readiness!=="ReadyForQuotation"&&"design readiness must be Ready for quotation"].filter(Boolean).length?`To move to Proposal / Quotation, ${[!profileDone(l)&&"complete the lead profile (product interest, quantity, requested deadline) and the design route",l.design_readiness!=="ReadyForQuotation"&&"design readiness must be Ready for quotation"].filter(Boolean).join("; ")}.`:"";
  case "PROPOSAL_QUOTATION":return "Sample & Contract and Closed Won follow the order automatically.";
  case "SAMPLE_CONTRACT":return "Closed Won is set automatically when the deposit is confirmed.";
  default:return "";
 }
}

/** Posts a Sales Pipeline command with a stable Idempotency-Key per payload; shared by the case page and the board. */
export function useLeadCommand(salesView:boolean){
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const keys=useRef(new Map<string,string>());
 const scope=salesView?"?scope=sales":"";
 const command:Command=async body=>{
  setBusy(true);setError("");const payload=JSON.stringify(body);
  let key=keys.current.get(payload);if(!key){key=crypto.randomUUID();keys.current.set(payload,key);}
  try{
   const r=await fetch(`/api/sales/pipeline${scope}`,{method:"POST",headers:{"content-type":"application/json","idempotency-key":key},body:payload});
   const b=await r.json();
   if(r.status===401){signIn();return false;}
   if(!r.ok){if(r.status===409)window.dispatchEvent(new Event("lead:refresh"));throw Error(b.error.message);}
   window.dispatchEvent(new Event("lead:refresh"));return true;
  }catch(e){setError(e instanceof Error?e.message:"Could not save the case.");return false;}
  finally{setBusy(false);}
 };
 return {command,busy,error,setError};
}

export function SalesCaseCrm({id,requestId,salesView,admin,converted,header,top,orderTab}:{
 id:string;requestId:string|null;salesView:boolean;admin:boolean;converted:boolean;header:ReactNode;top:ReactNode;orderTab:ReactNode;
}){
 const {command,busy,error,setError}=useLeadCommand(salesView);
 const [assignFor,setAssignFor]=useState<Lead[]|null>(null),[lostFor,setLostFor]=useState<Lead|null>(null);
 const [sales,setSales]=useState<Sales[]>([]);
 const scope=salesView?"?scope=sales":"";
 useEffect(()=>{
  if(!assignFor)return;
  const controller=new AbortController();
  fetch("/api/sales/pipeline?page_size=1",{signal:controller.signal,cache:"no-store"})
   .then(async r=>{if(!r.ok)throw Error("Could not load available Sales staff.");setSales((await r.json()).sales);})
   .catch(e=>{if(!controller.signal.aborted)setError(e.message);});
  return ()=>controller.abort();
 },[assignFor]);
 async function move(lead:Lead,stage:string){
  if(stage==="CLOSED_LOST"){setLostFor(lead);return;}
  if(stage==="ASSIGNED"){setAssignFor([lead]);return;}
  if(!targets(lead,admin).includes(stage))return;
  await command({action:"stage",consultation_id:id,expected_version:Number(lead.version),target_stage:stage,fields:{}});
 }
 return <>
  {error&&<p className="pipeline-error" role="alert">{error}</p>}
  <LeadPanel id={id} requestId={requestId} failed={!!error} salesView={salesView} admin={admin} converted={converted} header={header} top={top} orderTab={orderTab} command={command} busy={busy} onMove={move} onAssign={lead=>setAssignFor([lead])}/>
  {assignFor&&<AssignDialog leads={assignFor} sales={sales} command={command} onClose={()=>setAssignFor(null)}/>}
  {lostFor&&<LostDialog lead={lostFor} command={command} onClose={()=>setLostFor(null)}/>}
 </>;
}

/** Staff assignment keeps the existing version and idempotency checks. */
export function AssignDialog({leads,sales,command,onClose}:{leads:Lead[];sales:Sales[];command:Command;onClose:()=>void}){
 const[owner,setOwner]=useState(""),[filter,setFilter]=useState(""),[results,setResults]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{ref.current?.showModal();},[]);
 const reassign=leads.length===1&&!!leads[0].owner_staff_id,done=Object.keys(results).length===leads.length;
 async function submit(){setBusy(true);const out:Record<string,string>={};
  for(const l of leads){if(!l.customer_model){out[l.consultation_id]="Skipped: classify first";continue;}const ok=await command({action:"assign",consultation_id:l.consultation_id,expected_version:Number(l.version),sales_user_id:owner});out[l.consultation_id]=ok?"Assigned":"Failed — see the message above";setResults({...out});}
  setResults(out);setBusy(false);}
 const q=filter.trim().toLowerCase(),shown=sales.filter(s=>!q||s.full_name.toLowerCase().includes(q)||(s.email??"").toLowerCase().includes(q));
 return <dialog ref={ref} className="pipeline-dialog assign-dialog" onClose={onClose} aria-labelledby="assign-title">
  <header className="assign-head"><h2 id="assign-title">{reassign?"Reassign lead":`Assign lead${leads.length>1?"s":""} to Sales`}</h2>
   <button type="button" className="assign-x" aria-label="Close" onClick={()=>ref.current?.close()}>×</button></header>
  <ul className="assign-leads">{leads.map(l=><li key={l.consultation_id}>
   <div className="assign-who"><span className="pb-avatar" style={{background:avatarColour(l.full_name)}} aria-hidden="true">{initials(l.full_name)}</span><b>{l.full_name}</b><span className="assign-model">{modelLabel(l.customer_model)}</span></div>
   {l.requirement_summary&&<p className="assign-summary"><small>Requirement summary</small>{l.requirement_summary}</p>}
   <p className="assign-flow">{reassign?<span>Current owner: {l.owner_name??"—"}</span>:<><span><i/>Lead In</span><em>→</em><span><i className="is-to"/>Assigned</span></>}</p>
   {results[l.consultation_id]&&<b role="status" className="assign-result">{results[l.consultation_id]}</b>}</li>)}</ul>
  {!done&&<div className="assign-pick"><span className="assign-label" id="assign-to-label">Assign to <i>*</i></span>
   <input type="search" placeholder="Search Sales by name or email" value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Search Sales"/>
   <div className="assign-list" role="radiogroup" aria-labelledby="assign-to-label">{shown.map(s=><label key={s.user_id} className="assign-row"><input type="radio" name="assign-owner" value={s.user_id} checked={owner===s.user_id} onChange={()=>setOwner(s.user_id)}/>
    <span className="assign-radio" aria-hidden="true"/><span className="pb-avatar is-sales" style={{background:avatarColour(s.full_name)}} aria-hidden="true">{initials(s.full_name)}</span>
    <span className="assign-name"><b>{s.full_name}</b>{s.email&&<small>{s.email}</small>}</span><span className="assign-open">{s.open_leads??0} open leads</span></label>)}
    {!shown.length&&<p className="assign-none">No Sales matches.</p>}</div></div>}
  <footer className="assign-foot"><small>{!done&&!owner?"Select a Sales to continue.":""}</small>
   <button type="button" className="is-secondary" onClick={()=>ref.current?.close()}>{done?"Close":"Cancel"}</button>{!done&&<button type="button" disabled={busy||!owner} onClick={()=>void submit()}>{reassign?"Reassign":"Assign & move"}</button>}</footer>
 </dialog>;
}

/** S27 TR-06: Closed Lost needs a reason; Other needs a note. Rejected while a linked order is active. */
export function LostDialog({lead,command,onClose}:{lead:Lead;command:Command;onClose:()=>void}){
 const[reason,setReason]=useState(""),[note,setNote]=useState(""),[busy,setBusy]=useState(false),ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{ref.current?.showModal();},[]);
 return <dialog ref={ref} className="pipeline-dialog" onClose={onClose} aria-labelledby="lost-title"><h2 id="lost-title">Mark {lead.full_name} as lost</h2>
  <form onSubmit={e=>{e.preventDefault();setBusy(true);void command({action:"stage",consultation_id:lead.consultation_id,expected_version:Number(lead.version),target_stage:"CLOSED_LOST",fields:{lost_reason:reason,lost_note:note}}).then(ok=>{setBusy(false);if(ok)ref.current?.close();});}}>
   <label>Reason *<select required value={reason} onChange={e=>setReason(e.target.value)}><option value="">Choose reason</option>{Object.entries(LOST).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <label>Note{reason==="Other"?" *":""}<textarea rows={3} maxLength={500} required={reason==="Other"} value={note} onChange={e=>setNote(e.target.value)}/></label>
   <div className="pipeline-dialog-actions"><button type="button" className="is-secondary" onClick={()=>ref.current?.close()}>Cancel</button><button className="is-danger" disabled={busy||!reason||(reason==="Other"&&!note.trim())}>Mark as lost</button></div></form>
 </dialog>;
}

/** S27 §3.10–3.12 detail panel: header, stage path, lead fields, design requests and the Activity/Notes/Reviews tabs. */
function LeadPanel({id,requestId,failed,salesView,admin,converted,header,top,orderTab,command,busy,onMove,onAssign}:{
 id:string;requestId:string|null;failed:boolean;salesView:boolean;admin:boolean;converted:boolean;header:ReactNode;top:ReactNode;orderTab:ReactNode;command:Command;busy:boolean;
 onMove:(l:Lead,t:string)=>Promise<void>;onAssign:(l:Lead)=>void;
}){
 const[detail,setDetail]=useState<Detail>(),[error,setError]=useState(""),[tab,setTab]=useState<"design"|"order"|"notes"|"reviews">("design");
 const tabsRef=useRef<HTMLDivElement>(null);useGlidingInk(tabsRef,[tab,detail]);
 const latest=useRef(0);
 const fetchDetail=useCallback(async()=>{const run=++latest.current,r=await fetch(`/api/sales/pipeline/${id}${salesView?"?scope=sales":""}`,{cache:"no-store"}),b=await r.json();if(run!==latest.current)return;if(r.status===401){signIn();return;}if(!r.ok){if(r.status<500)setDetail(undefined);setError(r.status===404?"This lead is not in your scope (it may have been reassigned). Close this panel to continue.":`${b.error.message}`);return;}setDetail(b);setError("");},[id,salesView]);
 useEffect(()=>{const f=()=>void fetchDetail().catch(()=>{});f();window.addEventListener("lead:refresh",f);return()=>window.removeEventListener("lead:refresh",f);},[fetchDetail]);
 const act:Command=async body=>{const ok=await command(body);if(ok)await fetchDetail();return ok;};
 const l=detail?.lead,pending=detail?.reviews.filter(r=>r.status==="Pending").length??0;
 const requests=detail?.design_requests.filter(r=>!requestId||r.request_id===requestId)??[];
 const designs=detail?.designs.filter(d=>!requestId||d.request_id===requestId)??[];
 const request=requests[0],talking=tab==="notes"||tab==="reviews";
 return <section className="pipeline-case-crm case-grid" aria-label="Customer and design history">
  <div className="case-main">
  <div className="case-hero">
  {header}
  {l&&converted&&!closed(l.pipeline_stage)&&<>
   <p className="pipeline-hint">The stage follows the order, so this card is not moved by hand.{!l.owner_staff_id&&" No Sales owns this customer yet."}</p>
   {admin&&l.customer_model&&<div className="pipeline-actions"><button type="button" disabled={busy} onClick={()=>onAssign(l)}>{l.owner_staff_id?"Reassign":"Assign to Sales"}</button></div>}
  </>}
  {l&&!converted&&<>
   {l.pipeline_stage==="LEAD_IN"&&<p className="pipeline-hint">Lead In · waiting for assignment by the Sales Admin.</p>}
   {!failed&&blocked(l)&&<p className="pipeline-hint">{blocked(l)}</p>}
   {l.pipeline_stage==="CLOSED_LOST"&&<p className="pipeline-hint">Lost: {LOST[l.lost_reason??""]??l.lost_reason}{l.lost_note?` — ${l.lost_note}`:""}</p>}
   <StageActions lead={l} noContact={!detail.interactions?.length} admin={admin} busy={busy} command={act} onMove={t=>onMove(l,t)} onAssign={()=>onAssign(l)}/>
  </>}
  </div>
  {top}
  {error&&<p className="pipeline-error" role="alert">{error}</p>}
  {!l?!error&&<p role="status">Loading lead…</p>:<>
   <div ref={tabsRef} className="pipeline-tabs" role="tablist" aria-label="Lead details">
    <button role="tab" aria-selected={tab==="design"} onClick={()=>setTab("design")}>Design</button>
    {orderTab&&<button role="tab" aria-selected={tab==="order"} onClick={()=>setTab("order")}>Order</button>}
    <button role="tab" aria-selected={talking} onClick={()=>setTab("notes")}>Internal{pending?` (${pending})`:""}</button>
   </div>
   {tab==="order"&&orderTab}
   {tab==="design"&&<>
    <LeadDesigns oneRequest={!!requestId} lead={l} designs={designs} requests={requests} linkable={requestId?[]:detail.linkable_designs} busy={busy} command={act}
     requestCard={r=><LeadRequests showState={!requestId} stage={l.pipeline_stage} requests={[r]} consultationId={l.consultation_id} admin={admin} assessor={salesView} classified={!!l.customer_model} owned={!!l.owner_staff_id} onChanged={()=>{void fetchDetail();window.dispatchEvent(new Event("pipeline:refresh"));}} onRequestReview={details=>act({action:"review",consultation_id:l.consultation_id,body:details,request_type:"CommittedDueDateChange"})}/>}/>
    {!requestId&&!requests.length&&<p><a href={workspaceHref(`/consultant/design-workspace/new?lead=${l.consultation_id}`)}>Start a new design for this lead</a></p>}</>}
   {talking&&<div className="pipeline-chips case-subtabs" role="group" aria-label="Internal">{([["notes","Internal Notes"],["reviews",`Admin Reviews${pending?` (${pending} pending)`:""}`]] as const).map(([k,v])=><button key={k} type="button" aria-pressed={tab===k} onClick={()=>setTab(k)}>{v}</button>)}</div>}
   {tab==="notes"&&<NotesTab detail={detail} busy={busy} command={act}/>}
   {tab==="reviews"&&<ReviewsTab detail={detail} admin={admin} busy={busy} command={act}/>}
  </>}
  </div>
  {l&&<aside className="case-side">
   <section className="case-card case-customer"><header><h3>Customer</h3><span className="pipeline-badge">CRM Profile</span></header>
    <dl>{[["Name",request?.company_name??l.full_name],["Phone / Zalo",request?.contact_phone??null],["Call at",request?.preferred_contact_time?contactTimes[request.preferred_contact_time]:null],["Ordering for",request?.buyer_type?buyerLabel[request.buyer_type]??request.buyer_type:null],["Email",request?.contact_email??l.email??"—"],["Owner",l.owner_name??"—"],["Customer model",modelLabel(l.customer_model)]].map(([k,v])=>v&&<div key={String(k)}><dt>{k}</dt><dd>{v}{(k==="Phone / Zalo"||k==="Email")&&v!=="—"&&<CopyButton text={String(v)}/>}</dd></div>)}</dl>
   </section>
   {l.owner_staff_id&&WORKING.includes(l.pipeline_stage)&&<details className="case-card case-card-fold" open={l.pipeline_stage==="ASSIGNED"}><summary><span>Log interaction</span></summary><LogInteraction lead={l} busy={busy} command={act}/></details>}
   {l.pipeline_stage!=="LEAD_IN"&&<details className="case-card case-card-fold" open={["CONTACTED","DESIGN_CONSULTATION"].includes(l.pipeline_stage)}><summary><span>Lead profile</span></summary>
    <EditLead lead={l} busy={busy} command={act}/>
   </details>}
  </aside>}
 </section>;
}

function CopyButton({text}:{text:string}){
 const[done,setDone]=useState(false);
 return <button type="button" className="is-secondary case-copy" onClick={()=>void navigator.clipboard.writeText(text).then(()=>{setDone(true);setTimeout(()=>setDone(false),1500);})}>{done?"Copied":"Copy"}</button>;
}

function StageActions({lead,noContact,admin,busy,command,onMove,onAssign}:{lead:Lead;noContact:boolean;admin:boolean;busy:boolean;command:Command;onMove:(t:string)=>void;onAssign:()=>void}){
 const[model,setModel]=useState("");
 const base={consultation_id:lead.consultation_id,expected_version:Number(lead.version)},next=NEXT[lead.pipeline_stage];
 return <div className="pipeline-actions">
  {admin&&lead.pipeline_stage==="LEAD_IN"&&!lead.customer_model&&<form onSubmit={e=>{e.preventDefault();void command({...base,action:"classify",customer_model:model});}}><label>Classify customer model<select required value={model} onChange={e=>setModel(e.target.value)}><option value="">Choose model</option><option value="BusinessBuyer">Business Buyer</option><option value="Individual">Individual (B2C)</option></select></label><button disabled={busy||!model}>Classify</button></form>}
  {admin&&lead.customer_model&&!closed(lead.pipeline_stage)&&<button type="button" disabled={busy} onClick={onAssign}>{lead.owner_staff_id?"Reassign":"Assign & move"}</button>}
  {next&&<button type="button" disabled={busy||(next==="CONTACTED"&&noContact)||(next==="PROPOSAL_QUOTATION"&&(!profileDone(lead)||lead.design_readiness!=="ReadyForQuotation"))} onClick={()=>onMove(next)}><span>Move to</span>{" "}<span>{STAGE_LABEL[next]}</span></button>}
  {!closed(lead.pipeline_stage)&&(admin||lead.pipeline_stage!=="LEAD_IN")&&<button type="button" className="is-danger" disabled={busy} onClick={()=>onMove("CLOSED_LOST")}>Mark as lost</button>}
  {admin&&closed(lead.pipeline_stage)&&REOPEN.map(t=><button key={t} type="button" className="is-secondary" disabled={busy} onClick={()=>onMove(t)}><span>Reopen to</span>{" "}<span>{STAGE_LABEL[t]}</span></button>)}
 </div>;
}

function EditLead({lead,busy,command}:{lead:Lead;busy:boolean;command:Command}){
 const values=()=>({requirement_summary:lead.requirement_summary??"",product_interest:lead.product_interest??"",estimated_quantity:lead.estimated_quantity?String(lead.estimated_quantity):"",requested_deadline:lead.requested_deadline?.slice(0,10)??"",design_source:lead.design_source??""});
 const[open,setOpen]=useState(false),[f,setF]=useState(values),[opened,setOpened]=useState({version:0,values:""});
 // If a refresh brought other values for these fields, keep the version from when editing began so saving conflicts instead of overwriting them.
 const version=JSON.stringify(values())===opened.values?Number(lead.version):opened.version;
 const set=(k:keyof typeof f)=>(e:{target:{value:string}})=>setF(x=>({...x,[k]:e.target.value}));
 // Design & Spec and later: the profile is completed here. Requirement summary stays optional; the rest is required.
 const late=!["ASSIGNED","CONTACTED"].includes(lead.pipeline_stage),star=late?" *":"";
 // Editing replaces the values with their inputs, so no field is shown twice.
 const rows=(items:[string,ReactNode][])=><dl>{items.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
 const source=lead.design_source==="DonySupportRequired"?"Dony support required":lead.design_source==="CustomerProvided"?"Customer provided":"—";
 const rest=rows([...(late?[["Design readiness",lead.design_readiness==="ReadyForQuotation"?"Ready for quotation":"Not ready"]] as [string,ReactNode][]:[]),["Created",when(lead.created_at)]]);
 if(!open||closed(lead.pipeline_stage))return <div className="case-profile">{rows([["Requirement summary",lead.requirement_summary??"—"],["Product interest",lead.product_interest??"—"],["Estimated quantity",lead.estimated_quantity??"—"],["Requested deadline",day(lead.requested_deadline)],...(late?[["Design route",source]] as [string,ReactNode][]:[])])}{rest}{!closed(lead.pipeline_stage)&&<button type="button" className="pipeline-link" onClick={()=>{const v=values();setF(v);setOpened({version:Number(lead.version),values:JSON.stringify(v)});setOpen(true);}}>Edit lead</button>}</div>;
 return <div className="case-profile"><form className="pipeline-edit" onSubmit={e=>{e.preventDefault();void command({action:"edit",consultation_id:lead.consultation_id,expected_version:version,fields:{requirement_summary:f.requirement_summary,product_interest:f.product_interest,estimated_quantity:f.estimated_quantity?Number(f.estimated_quantity):null,requested_deadline:f.requested_deadline,...(late&&f.design_source?{design_source:f.design_source}:{})}}).then(ok=>{if(ok)setOpen(false);});}}>
  <label>Requirement summary (optional, 10–200)<input minLength={10} maxLength={200} value={f.requirement_summary} onChange={set("requirement_summary")}/></label>
  <label>Product interest{star}<input maxLength={200} required={late} value={f.product_interest} onChange={set("product_interest")}/></label>
  <label>Estimated quantity{star}<input type="number" min={1} step={1} required={late} value={f.estimated_quantity} onChange={set("estimated_quantity")}/></label>
  <label>Requested deadline{star}<input type="date" required={late} value={f.requested_deadline} onChange={set("requested_deadline")}/></label>
  {late&&<label>Design route *<select required value={f.design_source} onChange={set("design_source")}><option value="">Choose design route</option><option value="CustomerProvided">Customer provided</option>{lead.customer_model!=="ResellerShop"&&<option value="DonySupportRequired">Dony support required</option>}</select></label>}
  <div className="pipeline-dialog-actions"><button type="button" className="is-secondary" onClick={()=>setOpen(false)}>Cancel</button><button disabled={busy}>Save lead</button></div></form>{rest}</div>;
}

function LogInteraction({lead,busy,command}:{lead:Lead;busy:boolean;command:Command}){
 const now=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,16);
 const[type,setType]=useState("General"),[channel,setChannel]=useState("Phone"),[at,setAt]=useState(now),[summary,setSummary]=useState("");
 return <form className="pipeline-edit" onSubmit={e=>{e.preventDefault();void command({action:"interaction",consultation_id:lead.consultation_id,interaction_type:type,channel,summary,occurred_at:`${at}:00+07:00`}).then(ok=>{if(ok){setSummary("");setAt(now());}});}}>
  <b>Log interaction</b>
  <label>Type<select value={type} onChange={e=>setType(e.target.value)}><option value="General">General</option><option value="DesignDiscussion">Design discussion</option></select></label>
  <label>Channel<select value={channel} onChange={e=>setChannel(e.target.value)}>{["Phone","Email","Zalo","Messenger","Meeting","Other"].map(c=><option key={c} value={c}>{c}</option>)}</select></label>
  <label>When (Vietnam time)<input type="datetime-local" required max={now()} value={at} onChange={e=>setAt(e.target.value)}/></label>
  <label>Summary<textarea required minLength={1} maxLength={5000} rows={2} value={summary} onChange={e=>setSummary(e.target.value)}/></label>
  <div className="pipeline-dialog-actions"><button disabled={busy||!summary.trim()}>Save interaction</button></div></form>;
}

function NotesTab({detail,busy,command}:{detail:Detail;busy:boolean;command:Command}){
 const[body,setBody]=useState(""),[pin,setPin]=useState(false),pinned=detail.notes.filter(n=>n.pinned).length;
 return <section><form className="pipeline-edit" onSubmit={e=>{e.preventDefault();void command({action:"note",consultation_id:detail.lead.consultation_id,body,pinned:pin}).then(ok=>{if(ok){setBody("");setPin(false);}});}}>
  <label>Internal note (staff only)<textarea required maxLength={5000} rows={2} value={body} onChange={e=>setBody(e.target.value)}/></label>
  <label className="pipeline-check"><input type="checkbox" checked={pin} disabled={pinned>=3} onChange={e=>setPin(e.target.checked)}/> Pin to top {pinned>=3?"(3 pinned already)":""}</label>
  <div className="pipeline-dialog-actions"><button disabled={busy||!body.trim()}>Add note</button></div></form>
  {detail.notes.length?<ul className="pipeline-timeline">{detail.notes.map(n=><li key={n.note_id}>{n.pinned&&<b>Pinned · </b>}<time>{when(n.created_at)}</time> <b>{n.author_name}</b><p>{n.body}</p></li>)}</ul>:<p>No internal notes.</p>}</section>;
}

const REVIEW_STATUS:Record<string,string>={Pending:"Waiting for Admin",Approved:"Approved",Rejected:"Rejected"};
// Stored as "Request <id> (<uuid>): change … Reason: …" or "Requested: …\nReason: …"; show the two parts without the ids.
function reviewText(details:string){
 const text=details.replace(/^Request [0-9a-f]{8} \([0-9a-f-]{36}\):\s*/i,"").replace(/^Requested:\s*/,""),i=text.search(/Reason:/);
 return i<0?{ask:text.trim(),reason:""}:{ask:text.slice(0,i).trim(),reason:text.slice(i+7).trim()};
}
function ReviewsTab({detail,admin,busy,command}:{detail:Detail;admin:boolean;busy:boolean;command:Command}){
 const[type,setType]=useState("Other"),[value,setValue]=useState(""),[reason,setReason]=useState(""),[notes,setNotes]=useState<Record<string,string>>({});
 const id=detail.lead.consultation_id;
 return <section>{!admin&&<form className="pipeline-edit" onSubmit={e=>{e.preventDefault();void command({action:"review",consultation_id:id,request_type:type,body:`Requested: ${value.trim()}\nReason: ${reason.trim()}`}).then(ok=>{if(ok){setValue("");setReason("");}});}}>
   <b>Request Admin Review</b>
   <label>Type<select value={type} onChange={e=>setType(e.target.value)}><option value="CommittedDueDateChange">Committed due date change</option><option value="Other">Other — internal decision</option></select></label>
   <label>Requested value or proposal (1–500)<input required maxLength={500} value={value} onChange={e=>setValue(e.target.value)}/></label>
   <label>Reason (1–1000)<textarea required maxLength={1000} rows={2} value={reason} onChange={e=>setReason(e.target.value)}/></label>
   <div className="pipeline-dialog-actions"><button disabled={busy||!value.trim()||!reason.trim()}>Send to Sales Admin</button></div></form>}
  {detail.reviews.length?<ul className="case-reviews">{detail.reviews.map(r=>{const{ask,reason}=reviewText(r.details),due=r.request_type==="CommittedDueDateChange";
   return <li key={r.review_id} data-status={r.status}>
   <header><b>{due?"Request to change the design due date":"Request for a Sales Admin decision"}</b><span className="case-review-status">{REVIEW_STATUS[r.status]??r.status}</span></header>
   <dl>
    <div><dt>Sent by</dt><dd>{r.requester_name??"—"} · {when(r.created_at)}</dd></div>
    {ask&&<div><dt>Asking for</dt><dd>{ask}</dd></div>}
    {reason&&<div><dt>Reason</dt><dd>{reason}</dd></div>}
    {r.decided_at&&<div><dt>Answered by</dt><dd>{r.decider_name??"—"} · {when(r.decided_at)}</dd></div>}
    {r.decision_note&&<div><dt>Admin's note</dt><dd>{r.decision_note}</dd></div>}
   </dl>
   {due&&r.status==="Approved"&&<p className="case-review-next">Approving does not change the date by itself. The Sales Admin sets the new date in the Design tab.</p>}
   {admin&&r.status==="Pending"&&<div className="pipeline-edit"><label>Decision note (required to reject)<textarea maxLength={1000} rows={2} value={notes[r.review_id]??""} onChange={e=>setNotes(x=>({...x,[r.review_id]:e.target.value}))}/></label>
    <div className="pipeline-dialog-actions"><button type="button" disabled={busy} onClick={()=>void command({action:"review_decide",consultation_id:id,review_id:r.review_id,decision:"Approved",decision_note:notes[r.review_id]??""})}>Approve</button>
     <button type="button" className="is-danger" disabled={busy||!(notes[r.review_id]??"").trim()} onClick={async ()=>{if(await confirmDialog("Reject this Admin Review?"))void command({action:"review_decide",consultation_id:id,review_id:r.review_id,decision:"Rejected",decision_note:notes[r.review_id]??""});}}>Reject</button></div></div>}</li>;})}</ul>:<p className="case-chat-empty">No one has asked the Sales Admin for approval yet.</p>}</section>;
}
