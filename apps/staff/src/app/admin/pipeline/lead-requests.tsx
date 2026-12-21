"use client";
import {CustomerCancelled} from "../../customer-cancelled";
import {useEffect,useRef,useState} from "react";
import {awaitingAssessment,committedDueState,type ContactTime} from "../../../../../../packages/domain/design/request";
import {workspaceHref} from "./lead-designs";

// S27 §3.11 (staff plan 1.2): every DesignRequest linked to this lead, newest first. MFG-05 owns the data; this view is
// read-only and keeps two requests on one lead apart by id, product, deadline, fee and their own designs.
export type LeadRequest={request_id:string;state:string;version:number;created_at:string;product_name:string;requirements:string;requested_deadline:string|null;buyer_type?:string|null;estimated_quantity?:number|null;contact_phone?:string|null;contact_email?:string|null;preferred_contact_time?:ContactTime|null;company_name?:string|null;
 complexity:string|null;rationale:string|null;rejection_reason:string|null;fee_vnd:string|number|null;proposal_version:number|null;accepted_fee_vnd:string|number|null;accepted_fee_version:number|null;accepted_at:string|null;
 committed_due_at:string|null;assignee_name:string|null;designs:{design_id:string;status:string;current_version:number;shared_version:number|null}[]};
const vnd=(n:string|number)=>`${Number(n).toLocaleString("vi-VN")} VND`;
const day=(t:string)=>new Date(t.length===10?`${t}T00:00:00+07:00`:t).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
const when=(t:string)=>new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
export const buyerLabel:Record<string,string>={BusinessBuyer:"Company",Individual:"Individual (B2C)",ResellerShop:"Reseller Shop"};
export const stateLabel:Record<string,string>={Submitted:"Submitted",UnderReview:"Under review",FeeProposed:"Fee proposed",Approved:"Approved",Assigned:"Assigned",InProgress:"In progress",Delivered:"Delivered",Cancelled:"Cancelled",Rejected:"Rejected"};

function assessment(r:LeadRequest){
 if(r.state==="Rejected")return `Rejected: ${r.rejection_reason??"—"}`;
 if(!r.complexity)return awaitingAssessment(r.state)?"Awaiting Sales Admin assessment":"Not assessed";
 return <><span>{r.complexity}</span>{r.rationale?` — ${r.rationale}`:""}</>;
}
export function requestFee(r:LeadRequest){
 if(r.accepted_fee_vnd!==null)return <>{vnd(r.accepted_fee_vnd)} · <span>Customer agreed</span></>;
 if(r.complexity==="Simple")return "Free";
 if(r.fee_vnd!==null)return <>{vnd(r.fee_vnd)} · <span>Waiting for the customer to agree</span></>;
 return "—";
}
export function requestDue(r:LeadRequest){
 const s=committedDueState(r);
 return s==="Missing"?<b className="lead-request-due is-missing">Missing</b>:s==="Overdue"?<b className="lead-request-due is-overdue">Overdue · {when(r.committed_due_at!)}</b>:s==="Set"?when(r.committed_due_at!):s==="Closed"?(r.committed_due_at?when(r.committed_due_at):"—"):r.state==="Approved"?"Not yet (waiting for a lead owner)":"Not yet (set after assignment)";
}

// datetime-local in Vietnam time (fixed UTC+7, no DST) → absolute ISO time the server stores.
const vnLocal=(t:Date)=>new Date(t.getTime()+7*3600000).toISOString().slice(0,16);
const fromVnLocal=(v:string)=>`${v}:00+07:00`;

// One idempotency key per distinct payload so a retry never applies twice; a conflict reloads the request.
function useRequestCommand(r:LeadRequest,onDone:()=>void){
 const[busy,setBusy]=useState(false),[error,setError]=useState(""),keys=useRef(new Map<string,string>());
 async function send(body:Record<string,unknown>){const payload=JSON.stringify({...body,expected_version:r.version});let key=keys.current.get(payload);if(!key){key=crypto.randomUUID();keys.current.set(payload,key);}
  setBusy(true);setError("");try{const res=await fetch("/api/admin/design-requests",{method:"POST",headers:{"content-type":"application/json","idempotency-key":key,"x-design-request-id":r.request_id},body:payload}),b=await res.json();if(!res.ok)throw Error(`${b.error.code}: ${b.error.message}`);onDone();}
  catch(e){setError(e instanceof Error?e.message:"The request could not be updated.");if(String(e).includes("CONFLICT"))onDone();}finally{setBusy(false);}}
 return {send,busy,error};
}

// S27 §3.11 Set / Change committed due date (Sales Admin only; staff plan 1.4): absolute, later than now, after assignment.
function DueControl({r,onDone}:{r:LeadRequest;onDone:()=>void}){
 const[value,setValue]=useState(r.committed_due_at?vnLocal(new Date(r.committed_due_at)):""),{send,busy,error}=useRequestCommand(r,onDone);
 return <form className="lead-request-assess lead-request-due-form" onSubmit={e=>{e.preventDefault();void send({action:"set_due",committed_due_at:fromVnLocal(value)});}}>
  <label>{r.committed_due_at?"Change committed due date":"Set committed due date"} (Vietnam time)<input type="datetime-local" required min={vnLocal(new Date())} value={value} onChange={e=>setValue(e.target.value)}/></label>
  <div><button disabled={busy||!value||(!!r.committed_due_at&&fromVnLocal(value)===fromVnLocal(vnLocal(new Date(r.committed_due_at))))}>{r.committed_due_at?"Change due date":"Set due date"}</button></div>{error&&<p role="alert">{error}</p>}</form>;
}

// S28: a Sales cannot change committed_due_at; it asks the Sales Admin through an Admin Review of that type.
function DueChangeRequest({r,onRequest}:{r:LeadRequest;onRequest:(details:string)=>Promise<boolean>}){
 const[open,setOpen]=useState(false),[value,setValue]=useState(""),[reason,setReason]=useState(""),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
 if(done)return <p className="lead-request-assess-note" role="status">Due date change sent to the Sales Admin for review.</p>;
 if(!open)return <button type="button" className="lead-request-link" onClick={()=>setOpen(true)}>Request due date change</button>;
 return <form className="lead-request-assess" onSubmit={e=>{e.preventDefault();setBusy(true);void onRequest(`Request ${r.request_id.slice(0,8)} (${r.request_id}): change committed due to ${when(fromVnLocal(value))}. Reason: ${reason.trim()}`).then(ok=>{if(ok)setDone(true);}).finally(()=>setBusy(false));}}>
  <label>Proposed committed due date (Vietnam time)<input type="datetime-local" required min={vnLocal(new Date())} value={value} onChange={e=>setValue(e.target.value)}/></label>
  <label>Reason<textarea required minLength={1} maxLength={1000} rows={2} value={reason} onChange={e=>setReason(e.target.value)}/></label>
  <div><button type="button" className="is-secondary" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button><button disabled={busy||!value||!reason.trim()}>Send to Sales Admin</button></div></form>;
}

// S27 §3.11 Design service assessment (Sales Admin only; staff plan 1.3). The server re-checks role, state, version and
// lead classification; the customer accepts a Complex fee at S26, never staff.
function Assessment({r,classified,owned,onDone}:{r:LeadRequest;classified:boolean;owned:boolean;onDone:()=>void}){
 const[complexity,setComplexity]=useState<"Simple"|"Complex">("Simple"),[rationale,setRationale]=useState(""),[fee,setFee]=useState(""),[due,setDue]=useState(""),[reason,setReason]=useState(""),[rejecting,setRejecting]=useState(false),[changing,setChanging]=useState(false),{send,busy,error}=useRequestCommand(r,onDone);
 useEffect(()=>{if(!["Submitted","UnderReview"].includes(r.state))return;fetch(`/api/admin/design-requests?request_id=${r.request_id}`,{cache:"no-store"}).then(x=>x.json()).then(b=>{if(b.suggested_fee_vnd)setFee(f=>f||String(b.suggested_fee_vnd));}).catch(()=>{});},[r.request_id,r.state]);
 if(!classified)return <p className="lead-request-assess-note" role="status">Classify this lead as Business Buyer or Reseller Shop before assessing its design request.</p>;
 // A fee the Customer has not accepted can be changed after talking to them.
 const revising=r.state==="FeeProposed";
 if(revising&&!changing)return <div className="lead-request-assess"><button type="button" className="is-secondary" onClick={()=>{setComplexity("Complex");setFee(String(r.fee_vnd??""));setChanging(true);}}>Change the fee</button></div>;
 if(!["Submitted","UnderReview"].includes(r.state)&&!revising)return null;
 const feeValue=Number(fee),validFee=complexity==="Simple"||(Number.isSafeInteger(feeValue)&&feeValue>=1&&feeValue<=9999999999);
 return <div className="lead-request-assess"><b>Design service assessment</b> <small>Lead owner (PIC) or Sales Admin{r.requested_deadline?` · customer deadline ${day(r.requested_deadline)}`:""}</small>
  {!rejecting?<form onSubmit={e=>{e.preventDefault();void send({action:"assess",complexity,rationale,fee_vnd:complexity==="Simple"?0:feeValue,...(complexity==="Simple"&&due?{committed_due_at:fromVnLocal(due)}:{})});}}>
   <label>Complexity<select value={complexity} onChange={e=>setComplexity(e.target.value as "Simple"|"Complex")}><option value="Simple">Simple</option><option value="Complex">Complex</option></select></label>
   <label>Rationale<textarea required minLength={1} maxLength={500} rows={2} value={rationale} onChange={e=>setRationale(e.target.value)}/></label>
   {complexity==="Complex"&&<label>Proposed design fee (VND)<input type="number" min={1} max={9999999999} step={1} required value={fee} onChange={e=>setFee(e.target.value)}/></label>}
   {complexity==="Simple"&&owned&&<label>Committed due date (optional, Vietnam time)<input type="datetime-local" min={vnLocal(new Date())} value={due} onChange={e=>setDue(e.target.value)}/></label>}
   <p className="lead-request-assess-note">{complexity==="Simple"?(owned?"Simple: approved with a 0 VND fee and assigned to the lead owner now. A missing due date does not block assignment.":"Simple: approved with a 0 VND fee; it is assigned when the lead gets a Sales owner. Set the due date after that."):"Complex: the customer must accept this fee in S26; the request is then assigned to the lead owner and you set the due date."}</p>
   <div><button type="button" className="is-secondary" disabled={busy} onClick={()=>revising?setChanging(false):setRejecting(true)}>{revising?"Cancel":"Reject request"}</button><button disabled={busy||!rationale.trim()||!validFee}>{revising?"Send the new fee":"Complete assessment"}</button></div></form>
  :<form onSubmit={e=>{e.preventDefault();void send({action:"reject",rejection_reason:reason});}}><label>Reason shown to the customer<textarea required minLength={1} maxLength={500} rows={2} value={reason} onChange={e=>setReason(e.target.value)}/></label>
   <div><button type="button" className="is-secondary" disabled={busy} onClick={()=>setRejecting(false)}>Back</button><button className="is-danger" disabled={busy||!reason.trim()}>Reject request</button></div></form>}
  {error&&<p role="alert">{error}</p>}</div>;
}

export function LeadRequests({requests,consultationId,admin=false,assessor=false,classified=true,owned=false,onChanged=()=>{},onRequestReview,showState=true,stage=""}:{assessor?:boolean;showState?:boolean;stage?:string;requests:LeadRequest[];consultationId:string;admin?:boolean;classified?:boolean;owned?:boolean;onChanged?:()=>void;onRequestReview?:(details:string)=>Promise<boolean>}){
 // Design work happens while the lead is open and before an order runs; a closed lead or one already in an order stage only shows what exists.
 const lost=stage.startsWith("CLOSED_"),canDesign=!stage||["ASSIGNED","CONTACTED","DESIGN_CONSULTATION"].includes(stage);
 const designWhy=(s:string)=>lost||["Cancelled","Rejected","Delivered"].includes(s)?"—":["Submitted","UnderReview"].includes(s)?"Waiting for assessment":s==="FeeProposed"?"Waiting for the customer to accept the fee":s==="Approved"?"Waiting for a Sales owner":!canDesign?"Closed for new designs after Design & Spec":"—";
 if(!requests.length)return <p className="lead-requests-empty">No design request yet. The Customer creates one at S24.</p>;
 return <ol className="lead-requests">{requests.map(r=><li key={r.request_id} className={awaitingAssessment(r.state)?"is-awaiting":""}>
  <header><b>Request {`YC-${r.request_id.slice(0,8).toUpperCase()}`}</b>{showState&&<span className={`lead-request-state is-${r.state.toLowerCase()}`}>{stateLabel[r.state]??r.state}</span>}<small>Submitted {when(r.created_at)}</small></header>
  {r.state==="Cancelled"&&<CustomerCancelled requestId={r.request_id}/>}
  <p className="lead-request-text">{r.requirements}</p>
  <dl className="lead-request-facts">
   {r.requested_deadline&&<div><dt>Customer deadline</dt><dd>{day(r.requested_deadline)}</dd></div>}
   <div><dt>Assessment</dt><dd>{assessment(r)}</dd></div>
   <div><dt>Design fee</dt><dd>{requestFee(r)}</dd></div>
   {r.committed_due_at&&<div><dt>Committed due</dt><dd>{requestDue(r)}</dd></div>}
   {!r.designs.length&&<div><dt>Designs</dt><dd>{["Assigned","InProgress"].includes(r.state)&&canDesign?<a href={workspaceHref(`/consultant/design-workspace/new?lead=${consultationId}&request_id=${r.request_id}`)}>Add final design</a>:designWhy(r.state)}</dd></div>}
  </dl>
  {(admin||assessor)&&!lost&&!["LEAD_IN","ASSIGNED","CONTACTED"].includes(stage)&&(awaitingAssessment(r.state)||r.state==="FeeProposed")&&<Assessment r={r} classified={classified} owned={owned} onDone={onChanged}/>}
  {["Assigned","InProgress"].includes(r.state)&&!lost&&(admin?<DueControl key={`${r.request_id}:${r.version}`} r={r} onDone={onChanged}/>:onRequestReview&&<DueChangeRequest r={r} onRequest={onRequestReview}/>)}
 </li>)}</ol>;
}

/** Board/List hint: awaiting assessment, and (staff plan 1.4) missing vs overdue commitments; missing is never overdue. */
export function RequestBadge({awaiting,total,missing=0,overdue=0}:{awaiting:number;total:number;missing?:number;overdue?:number}){
 if(!total)return null;
 const tags=[overdue>0&&<span key="o" className="lead-request-badge is-overdue">{overdue} overdue</span>,missing>0&&<span key="m" className="lead-request-badge is-missing">{missing} due date missing</span>,awaiting>0&&<span key="a" className="lead-request-badge is-awaiting">{awaiting} awaiting assessment</span>].filter(Boolean);
 return tags.length?<>{tags}</>:<span className="lead-request-badge">{total} request{total>1?"s":""}</span>;
}
