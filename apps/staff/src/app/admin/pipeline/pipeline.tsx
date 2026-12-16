"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import { useGlidingInk } from "../../ink-tabs";
import { LeadRequests, type LeadRequest } from "./lead-requests";
import { LeadDesigns, workspaceHref, type LeadDesign } from "./lead-designs";

// S27 (Sales Admin) and S28 (Sales) share this screen: one pipeline, the server decides scope and permissions.
type Lead={consultation_id:string;customer_id:string;full_name:string;email?:string;customer_model:string|null;pipeline_stage:string;owner_staff_id:string|null;owner_name?:string|null;version:number;
 requirement_summary?:string|null;product_interest?:string|null;estimated_quantity?:number|null;requested_deadline?:string|null;design_source?:string|null;design_readiness?:string|null;lost_reason?:string|null;lost_note?:string|null;
 created_at?:string;stage_entered_at?:string;design_checklist?:Record<string,boolean>;technical_adjustment_required?:boolean;technical_adjustment_reason?:string|null;ready_marked_at?:string|null;ready_marked_by_name?:string|null;last_activity_at?:string;request_count?:number;requests_awaiting_assessment?:number;requests_due_missing?:number;requests_overdue?:number};
type Sales={user_id:string;full_name:string;open_leads?:number};
type Detail={lead:Lead;design_requests:LeadRequest[];designs:LeadDesign[];linkable_designs:{design_id:string;name:string|null;current_version:number;status:string}[];notes:{note_id:string;body:string;pinned:boolean;created_at:string;author_name:string|null}[];
 reviews:{review_id:string;request_type:string;details:string;status:string;decision_note:string|null;created_at:string;decided_at:string|null;requester_name:string|null;decider_name:string|null}[];
 activity:{at:string;kind:string;actor:string|null;text:string}[]};
type Command=(b:Record<string,unknown>)=>Promise<boolean>;

const STAGE_LABEL:Record<string,string>={QUALIFIED:"Qualified",LEAD_IN:"Lead In",ASSIGNED:"Assigned",CONTACTED:"Contacted",DESIGN_CONSULTATION:"Design & Spec Alignment",PROPOSAL_QUOTATION:"Proposal / Quotation",SAMPLE_CONTRACT:"Sample & Contract",CLOSED_WON:"Closed Won",CLOSED_LOST:"Closed Lost"};
const NEXT:Record<string,string>={ASSIGNED:"CONTACTED",CONTACTED:"DESIGN_CONSULTATION",DESIGN_CONSULTATION:"PROPOSAL_QUOTATION",PROPOSAL_QUOTATION:"SAMPLE_CONTRACT"};
const REOPEN=["CONTACTED","DESIGN_CONSULTATION","PROPOSAL_QUOTATION"];
const LOST:Record<string,string>={PriceNotAccepted:"Price not accepted",BelowMOQ:"Below MOQ",DeadlineNotFeasible:"Deadline not feasible",ChoseAnotherSupplier:"Chose another supplier",NoResponse:"No response",RequirementsChanged:"Requirements changed",Duplicate:"Duplicate",Other:"Other"};
const closed=(s:string)=>s==="CLOSED_WON"||s==="CLOSED_LOST";
const modelLabel=(v:string|null|undefined)=>v==="BusinessBuyer"?"Business Buyer":v==="ResellerShop"?"Reseller Shop":v==="Individual"?"Individual (B2C)":"Unclassified";
const when=(t?:string|null)=>t?new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
const day=(t?:string|null)=>t?new Date(`${t.slice(0,10)}T00:00:00+07:00`).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
/** Expired session: sign in again and return to this exact board/lead (the login API validates return_to). */
const signIn=()=>location.assign(`/staff/login?return_to=${encodeURIComponent(location.pathname+location.search)}`);
const qualified=(l:Lead)=>!!(l.requirement_summary&&l.product_interest&&l.estimated_quantity&&l.requested_deadline);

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
  case "CONTACTED":return qualified(l)?"":"Fill in the requirement summary, product interest, estimated quantity and requested deadline before starting design alignment.";
  case "DESIGN_CONSULTATION":return l.design_readiness==="ReadyForQuotation"?"":"To move to Proposal / Quotation, design readiness must be Ready for quotation.";
  case "PROPOSAL_QUOTATION":return "Confirm that the customer agreed to proceed with the quotation.";
  case "SAMPLE_CONTRACT":return "Closed Won is set automatically when the deposit is confirmed.";
  default:return "";
 }
}

export function SalesCaseCrm({id,requestId,salesView,admin,converted}:{
 id:string;requestId:string|null;salesView:boolean;admin:boolean;converted:boolean;
}){
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const [assignFor,setAssignFor]=useState<Lead[]|null>(null),[lostFor,setLostFor]=useState<Lead|null>(null);
 const [sales,setSales]=useState<Sales[]>([]);
 const keys=useRef(new Map<string,string>());
 const scope=salesView?"?scope=sales":"";
 useEffect(()=>{
  if(!assignFor)return;
  const controller=new AbortController();
  fetch("/api/sales/pipeline?page_size=1",{signal:controller.signal,cache:"no-store"})
   .then(async r=>{if(!r.ok)throw Error("Could not load available Sales staff.");setSales((await r.json()).sales);})
   .catch(e=>{if(!controller.signal.aborted)setError(e.message);});
  return ()=>controller.abort();
 },[assignFor]);
 const command:Command=async body=>{
  setBusy(true);setError("");const payload=JSON.stringify(body);
  let key=keys.current.get(payload);if(!key){key=crypto.randomUUID();keys.current.set(payload,key);}
  try{
   const r=await fetch(`/api/sales/pipeline${scope}`,{method:"POST",headers:{"content-type":"application/json","idempotency-key":key},body:payload});
   const b=await r.json();
   if(r.status===401){signIn();return false;}
   if(!r.ok)throw Error(b.error.message);
   window.dispatchEvent(new Event("lead:refresh"));return true;
  }catch(e){setError(e instanceof Error?e.message:"Could not save the case.");return false;}
  finally{setBusy(false);}
 };
 async function move(lead:Lead,stage:string){
  if(stage==="CLOSED_LOST"){setLostFor(lead);return;}
  if(stage==="ASSIGNED"){setAssignFor([lead]);return;}
  if(!targets(lead,admin).includes(stage))return;
  await command({action:"stage",consultation_id:id,expected_version:Number(lead.version),target_stage:stage,
   fields:stage==="DESIGN_CONSULTATION"?{design_source:lead.design_source??"CustomerProvided"}:{}});
 }
 return <>
  {error&&<p className="pipeline-error" role="alert">{error}</p>}
  <LeadPanel id={id} requestId={requestId} salesView={salesView} admin={admin} converted={converted} command={command} busy={busy} onMove={move} onAssign={lead=>setAssignFor([lead])}/>
  {assignFor&&<AssignDialog leads={assignFor} sales={sales} command={command} onClose={()=>setAssignFor(null)}/>}
  {lostFor&&<LostDialog lead={lostFor} command={command} onClose={()=>setLostFor(null)}/>}
 </>;
}

/** Staff assignment keeps the existing version and idempotency checks. */
function AssignDialog({leads,sales,command,onClose}:{leads:Lead[];sales:Sales[];command:Command;onClose:()=>void}){
 const[owner,setOwner]=useState(""),[filter,setFilter]=useState(""),[results,setResults]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{ref.current?.showModal();},[]);
 const reassign=leads.length===1&&!!leads[0].owner_staff_id,done=Object.keys(results).length===leads.length;
 async function submit(){setBusy(true);const out:Record<string,string>={};
  for(const l of leads){if(!l.customer_model){out[l.consultation_id]="Skipped: classify first";continue;}const ok=await command({action:"assign",consultation_id:l.consultation_id,expected_version:Number(l.version),sales_user_id:owner});out[l.consultation_id]=ok?"Assigned":"Failed — see the message above";setResults({...out});}
  setResults(out);setBusy(false);}
 return <dialog ref={ref} className="pipeline-dialog" onClose={onClose} aria-labelledby="assign-title">
  <h2 id="assign-title">{reassign?"Reassign lead":`Assign lead${leads.length>1?"s":""} to Sales`}</h2>
  <ul className="pipeline-dialog-leads">{leads.map(l=><li key={l.consultation_id}><b>{l.full_name}</b> <span className="pipeline-badge">{modelLabel(l.customer_model)}</span>{l.requirement_summary&&<small>{l.requirement_summary}</small>}
   <small>{reassign?`Current owner: ${l.owner_name??"—"}`:"Lead In → Assigned"}</small>{results[l.consultation_id]&&<b role="status"> {results[l.consultation_id]}</b>}</li>)}</ul>
  {!done&&<fieldset><legend>Assign to *</legend><input type="search" placeholder="Search Sales" value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Search Sales"/>
   {sales.filter(s=>s.full_name.toLowerCase().includes(filter.toLowerCase())).map(s=><label key={s.user_id}><input type="radio" name="assign-owner" value={s.user_id} checked={owner===s.user_id} onChange={()=>setOwner(s.user_id)}/> {s.full_name} <small>{s.open_leads??0} open leads</small></label>)}</fieldset>}
  <div className="pipeline-dialog-actions"><button type="button" className="is-secondary" onClick={()=>ref.current?.close()}>{done?"Close":"Cancel"}</button>{!done&&<button type="button" disabled={busy||!owner} onClick={()=>void submit()}>{reassign?"Reassign":"Assign & move"}</button>}</div>
 </dialog>;
}

/** S27 TR-06: Closed Lost needs a reason; Other needs a note. Rejected while a linked order is active. */
function LostDialog({lead,command,onClose}:{lead:Lead;command:Command;onClose:()=>void}){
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
function LeadPanel({id,requestId,salesView,admin,converted,command,busy,onMove,onAssign}:{
 id:string;requestId:string|null;salesView:boolean;admin:boolean;converted:boolean;command:Command;busy:boolean;
 onMove:(l:Lead,t:string)=>Promise<void>;onAssign:(l:Lead)=>void;
}){
 const[detail,setDetail]=useState<Detail>(),[error,setError]=useState(""),[tab,setTab]=useState<"activity"|"design"|"notes"|"reviews">(requestId?"design":"activity");
 const tabsRef=useRef<HTMLDivElement>(null);useGlidingInk(tabsRef,[tab,detail]);
 const fetchDetail=useCallback(async()=>{const r=await fetch(`/api/sales/pipeline/${id}${salesView?"?scope=sales":""}`,{cache:"no-store"}),b=await r.json();if(r.status===401){signIn();return;}if(!r.ok){setDetail(undefined);setError(r.status===404?"This lead is not in your scope (it may have been reassigned). Close this panel to continue.":`${b.error.message}`);return;}setDetail(b);setError("");},[id,salesView]);
 useEffect(()=>{void fetchDetail();const f=()=>void fetchDetail();window.addEventListener("lead:refresh",f);return()=>window.removeEventListener("lead:refresh",f);},[fetchDetail]);
 const act:Command=async body=>{const ok=await command(body);if(ok)await fetchDetail();return ok;};
 const l=detail?.lead,pending=detail?.reviews.filter(r=>r.status==="Pending").length??0;
 const requests=detail?.design_requests.filter(r=>!requestId||r.request_id===requestId)??[];
 const designs=detail?.designs.filter(d=>!requestId||d.request_id===requestId)??[];
 return <section className="pipeline-case-crm" aria-label="Customer and design history">
  <h2>Customer and design history</h2>
  {error&&<p className="pipeline-error" role="alert">{error}</p>}
  {!l?!error&&<p role="status">Loading lead…</p>:<>
   {!converted&&<>
   {l.pipeline_stage==="LEAD_IN"&&<p className="pipeline-hint">Lead In · waiting for assignment by the Sales Admin.</p>}
   {blocked(l)&&<p className="pipeline-hint">{blocked(l)}</p>}
   {l.pipeline_stage==="CLOSED_LOST"&&<p className="pipeline-hint">Lost: {LOST[l.lost_reason??""]??l.lost_reason}{l.lost_note?` — ${l.lost_note}`:""}</p>}
   <StageActions lead={l} admin={admin} busy={busy} command={act} onMove={t=>onMove(l,t)} onAssign={()=>onAssign(l)}/>
   </>}
   <dl className="pipeline-fields">
    {[["Customer model",modelLabel(l.customer_model)],["Owner",l.owner_name??"—"],["Email",l.email??"—"],["Requirement summary",l.requirement_summary??"—"],["Product interest",l.product_interest??"—"],["Estimated quantity",l.estimated_quantity??"—"],["Requested deadline",day(l.requested_deadline)],["Design source",l.design_source==="DonySupportRequired"?"Dony support required":l.design_source==="CustomerProvided"?"Customer provided":"—"],["Design readiness",l.design_readiness==="ReadyForQuotation"?"Ready for quotation":"Not ready"],["Created",when(l.created_at)]].map(([k,v])=><div key={String(k)}><dt>{k}</dt><dd>{v}</dd></div>)}
   </dl>
   {!closed(l.pipeline_stage)&&<EditLead lead={l} busy={busy} command={act}/>}
   {l.owner_staff_id&&!closed(l.pipeline_stage)&&<LogInteraction lead={l} busy={busy} command={act}/>}
   <div ref={tabsRef} className="pipeline-tabs" role="tablist" aria-label="Lead details">{([["activity","Activity"],["design",`Design (${designs.length} designs · ${requests.length} requests)`],["notes","Internal Notes"],["reviews",`Admin Reviews${pending?` (${pending} pending)`:""}`]] as const).map(([k,v])=><button key={k} role="tab" aria-selected={tab===k} onClick={()=>setTab(k)}>{v}</button>)}</div>
   {tab==="activity"&&<ActivityTab items={detail.activity}/>}
   {tab==="design"&&<><LeadDesigns lead={l} designs={designs} linkable={requestId?[]:detail.linkable_designs} busy={busy} command={act}/>
    {!requestId&&<p><a href={workspaceHref(`/consultant/design-workspace/new?lead=${l.consultation_id}`)}>Start a new design for this lead</a></p>}
    <h3>Design requests ({requests.length})</h3>
    <LeadRequests requests={requests} consultationId={l.consultation_id} admin={admin} classified={!!l.customer_model} owned={!!l.owner_staff_id} onChanged={()=>{void fetchDetail();window.dispatchEvent(new Event("pipeline:refresh"));}} onRequestReview={details=>act({action:"review",consultation_id:l.consultation_id,body:details,request_type:"CommittedDueDateChange"})}/></>}
   {tab==="notes"&&<NotesTab detail={detail} busy={busy} command={act}/>}
   {tab==="reviews"&&<ReviewsTab detail={detail} admin={admin} busy={busy} command={act}/>}
  </>}
 </section>;
}

function StageActions({lead,admin,busy,command,onMove,onAssign}:{lead:Lead;admin:boolean;busy:boolean;command:Command;onMove:(t:string)=>void;onAssign:()=>void}){
 const[model,setModel]=useState(""),[source,setSource]=useState(lead.customer_model==="ResellerShop"?"CustomerProvided":"");
 const base={consultation_id:lead.consultation_id,expected_version:Number(lead.version)},next=NEXT[lead.pipeline_stage];
 return <div className="pipeline-actions">
  {admin&&lead.pipeline_stage==="LEAD_IN"&&<form onSubmit={e=>{e.preventDefault();void command({...base,action:"classify",customer_model:model});}}><label>{lead.customer_model?"Reclassify customer model (customer declared)":"Classify customer model"}<select required value={model} onChange={e=>setModel(e.target.value)}><option value="">Choose model</option><option value="BusinessBuyer">Business Buyer</option><option value="Individual">Individual (B2C)</option></select></label><button disabled={busy||!model}>Classify</button></form>}
  {admin&&lead.customer_model&&!closed(lead.pipeline_stage)&&<button type="button" disabled={busy} onClick={onAssign}>{lead.owner_staff_id?"Reassign":"Assign & move"}</button>}
  {next&&next!=="DESIGN_CONSULTATION"&&next!=="SAMPLE_CONTRACT"&&<button type="button" disabled={busy} onClick={()=>onMove(next)}><span>Move to</span>{" "}<span>{STAGE_LABEL[next]}</span></button>}
  {next==="SAMPLE_CONTRACT"&&<form onSubmit={e=>{e.preventDefault();void command({...base,action:"stage",target_stage:next,fields:{customer_confirmed:true}});}}>
   <label><input type="checkbox" required/>Customer agreed to proceed with the quotation</label>
   <button disabled={busy}>Move to Sample & Contract</button>
  </form>}
  {next==="DESIGN_CONSULTATION"&&<form onSubmit={e=>{e.preventDefault();void command({...base,action:"stage",target_stage:"DESIGN_CONSULTATION",fields:{design_source:source}});}}>
   <label>Design source<select value={source} disabled={lead.customer_model==="ResellerShop"} onChange={e=>setSource(e.target.value)}><option value="">Choose source</option><option value="CustomerProvided">Customer provided</option>{lead.customer_model!=="ResellerShop"&&<option value="DonySupportRequired">Dony support required</option>}</select></label><button disabled={busy||!source}>Move to Design & Spec Alignment</button></form>}
  {!closed(lead.pipeline_stage)&&(admin||lead.pipeline_stage!=="LEAD_IN")&&<button type="button" className="is-danger" disabled={busy} onClick={()=>onMove("CLOSED_LOST")}>Mark as lost</button>}
  {admin&&closed(lead.pipeline_stage)&&REOPEN.map(t=><button key={t} type="button" className="is-secondary" disabled={busy} onClick={()=>onMove(t)}><span>Reopen to</span>{" "}<span>{STAGE_LABEL[t]}</span></button>)}
 </div>;
}

function EditLead({lead,busy,command}:{lead:Lead;busy:boolean;command:Command}){
 const[open,setOpen]=useState(false),[f,setF]=useState({requirement_summary:lead.requirement_summary??"",product_interest:lead.product_interest??"",estimated_quantity:lead.estimated_quantity?String(lead.estimated_quantity):"",requested_deadline:lead.requested_deadline?.slice(0,10)??""});
 const set=(k:keyof typeof f)=>(e:{target:{value:string}})=>setF(x=>({...x,[k]:e.target.value}));
 if(!open)return <button type="button" className="pipeline-link" onClick={()=>setOpen(true)}>Edit lead</button>;
 return <form className="pipeline-edit" onSubmit={e=>{e.preventDefault();void command({action:"edit",consultation_id:lead.consultation_id,expected_version:Number(lead.version),fields:{...f,estimated_quantity:f.estimated_quantity?Number(f.estimated_quantity):null}}).then(ok=>{if(ok)setOpen(false);});}}>
  <label>Requirement summary (10–200)<input minLength={10} maxLength={200} value={f.requirement_summary} onChange={set("requirement_summary")}/></label>
  <label>Product interest<input maxLength={200} value={f.product_interest} onChange={set("product_interest")}/></label>
  <label>Estimated quantity<input type="number" min={1} step={1} value={f.estimated_quantity} onChange={set("estimated_quantity")}/></label>
  <label>Requested deadline<input type="date" value={f.requested_deadline} onChange={set("requested_deadline")}/></label>
  <div className="pipeline-dialog-actions"><button type="button" className="is-secondary" onClick={()=>setOpen(false)}>Cancel</button><button disabled={busy}>Save lead</button></div></form>;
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

function ActivityTab({items}:{items:Detail["activity"]}){
 const[kind,setKind]=useState("All"),shown=items.filter(i=>kind==="All"||i.kind===kind);
 return <section><div className="pipeline-chips" role="group" aria-label="Activity filter">{[["All","All"],["System","System"],["Customer","Customer interactions"],["Design","Design"],["Review","Admin reviews"]].map(([k,v])=><button key={k} type="button" aria-pressed={kind===k} onClick={()=>setKind(k)}>{v}</button>)}</div>
  {shown.length?<ol className="pipeline-timeline">{shown.map((a,i)=><li key={i}><time>{when(a.at)}</time> <b>{a.actor??"System"}</b> · {a.text.replaceAll(/[A-Z_]{4,}/g,s=>STAGE_LABEL[s]??s)}</li>)}</ol>:<p>No activity yet.</p>}</section>;
}

function NotesTab({detail,busy,command}:{detail:Detail;busy:boolean;command:Command}){
 const[body,setBody]=useState(""),[pin,setPin]=useState(false),pinned=detail.notes.filter(n=>n.pinned).length;
 return <section><form className="pipeline-edit" onSubmit={e=>{e.preventDefault();void command({action:"note",consultation_id:detail.lead.consultation_id,body,pinned:pin}).then(ok=>{if(ok){setBody("");setPin(false);}});}}>
  <label>Internal note (staff only)<textarea required maxLength={5000} rows={2} value={body} onChange={e=>setBody(e.target.value)}/></label>
  <label className="pipeline-check"><input type="checkbox" checked={pin} disabled={pinned>=3} onChange={e=>setPin(e.target.checked)}/> Pin to top {pinned>=3?"(3 pinned already)":""}</label>
  <div className="pipeline-dialog-actions"><button disabled={busy||!body.trim()}>Add note</button></div></form>
  {detail.notes.length?<ul className="pipeline-timeline">{detail.notes.map(n=><li key={n.note_id}>{n.pinned&&<b>Pinned · </b>}<time>{when(n.created_at)}</time> <b>{n.author_name}</b><p>{n.body}</p></li>)}</ul>:<p>No internal notes.</p>}</section>;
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
  <p className="pipeline-hint">A decision is a record only: it never changes prices, MOQ, quotes or orders. A committed due date change still needs the Sales Admin's Set/Change due date action.</p>
  {detail.reviews.length?<ul className="pipeline-timeline">{detail.reviews.map(r=><li key={r.review_id}><b>{r.request_type==="CommittedDueDateChange"?"Committed due date change":"Other"}</b> · <span className="pipeline-badge">{r.status}</span> · {r.requester_name} · <time>{when(r.created_at)}</time>
   <p className="pipeline-pre">{r.details}</p>{r.decided_at&&<p>Decided by {r.decider_name} {when(r.decided_at)}{r.decision_note?`: ${r.decision_note}`:""}</p>}
   {admin&&r.status==="Pending"&&<div className="pipeline-edit"><label>Decision note (required to reject)<textarea maxLength={1000} rows={2} value={notes[r.review_id]??""} onChange={e=>setNotes(x=>({...x,[r.review_id]:e.target.value}))}/></label>
    <div className="pipeline-dialog-actions"><button type="button" disabled={busy} onClick={()=>void command({action:"review_decide",consultation_id:id,review_id:r.review_id,decision:"Approved",decision_note:notes[r.review_id]??""})}>Approve</button>
     <button type="button" className="is-danger" disabled={busy||!(notes[r.review_id]??"").trim()} onClick={()=>{if(window.confirm("Reject this Admin Review?"))void command({action:"review_decide",consultation_id:id,review_id:r.review_id,decision:"Rejected",decision_note:notes[r.review_id]??""});}}>Reject</button></div></div>}</li>)}</ul>:<p>No admin reviews.</p>}</section>;
}
