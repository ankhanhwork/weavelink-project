"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import { ViewSwitch } from "../../view-switch";
import { useGlidingInk } from "../../ink-tabs";
import { RowMenu, TableFooter } from "../../table-kit";
import { LeadRequests, RequestBadge, type LeadRequest } from "./lead-requests";
import { LeadDesigns, workspaceHref, type LeadDesign } from "./lead-designs";

// S27 (Sales Admin) and S28 (Sales) share this screen: one pipeline, the server decides scope and permissions.
type Lead={consultation_id:string;customer_id:string;full_name:string;email?:string;customer_model:string|null;pipeline_stage:string;owner_staff_id:string|null;owner_name?:string|null;version:number;
 requirement_summary?:string|null;product_interest?:string|null;estimated_quantity?:number|null;requested_deadline?:string|null;design_source?:string|null;design_readiness?:string|null;lost_reason?:string|null;lost_note?:string|null;
 created_at?:string;stage_entered_at?:string;design_checklist?:Record<string,boolean>;technical_adjustment_required?:boolean;technical_adjustment_reason?:string|null;ready_marked_at?:string|null;ready_marked_by_name?:string|null;last_activity_at?:string;request_count?:number;requests_awaiting_assessment?:number;requests_due_missing?:number;requests_overdue?:number};
type Sales={user_id:string;full_name:string;open_leads?:number};
type Pipeline={leads:Lead[];sales:Sales[];customers:{user_id:string;full_name:string}[];can_assign:boolean;total:number;page:number;page_size:number;model_counts:Record<string,number>};
type Detail={lead:Lead;design_requests:LeadRequest[];designs:LeadDesign[];linkable_designs:{design_id:string;name:string|null;current_version:number;status:string}[];notes:{note_id:string;body:string;pinned:boolean;created_at:string;author_name:string|null}[];
 reviews:{review_id:string;request_type:string;details:string;status:string;decision_note:string|null;created_at:string;decided_at:string|null;requester_name:string|null;decider_name:string|null}[];
 activity:{at:string;kind:string;actor:string|null;text:string}[]};
type Command=(b:Record<string,unknown>)=>Promise<boolean>;

const STAGES=["LEAD_IN","ASSIGNED","CONTACTED","QUALIFIED","DESIGN_CONSULTATION","PROPOSAL_QUOTATION","CLOSED_WON","CLOSED_LOST"];
const STAGE_LABEL:Record<string,string>={LEAD_IN:"Lead In",ASSIGNED:"Assigned",CONTACTED:"Contacted",QUALIFIED:"Qualified",DESIGN_CONSULTATION:"Design & Spec Alignment",PROPOSAL_QUOTATION:"Proposal / Quotation",CLOSED_WON:"Closed Won",CLOSED_LOST:"Closed Lost"};
const NEXT:Record<string,string>={ASSIGNED:"CONTACTED",CONTACTED:"QUALIFIED",QUALIFIED:"DESIGN_CONSULTATION",DESIGN_CONSULTATION:"PROPOSAL_QUOTATION"};
const REOPEN=["QUALIFIED","DESIGN_CONSULTATION","PROPOSAL_QUOTATION"];
const LOST:Record<string,string>={PriceNotAccepted:"Price not accepted",BelowMOQ:"Below MOQ",DeadlineNotFeasible:"Deadline not feasible",ChoseAnotherSupplier:"Chose another supplier",NoResponse:"No response",RequirementsChanged:"Requirements changed",Duplicate:"Duplicate",Other:"Other"};
const TABS=[{key:"b2b",model:"BusinessBuyer",label:"B2B – Business Buyer"},{key:"b2b2c",model:"ResellerShop",label:"B2B2C – Reseller Shop"},{key:"unclassified",model:"Unclassified",label:"Unclassified"}] as const;
const closed=(s:string)=>s==="CLOSED_WON"||s==="CLOSED_LOST";
const modelLabel=(v:string|null|undefined)=>v==="BusinessBuyer"?"Business Buyer":v==="ResellerShop"?"Reseller Shop":"Unclassified";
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
  case "CONTACTED":return qualified(l)?"":"To move to Qualified, fill requirement summary, product interest, estimated quantity and requested deadline (Edit lead).";
  case "QUALIFIED":return l.design_source?"":"To move to Design & Spec Alignment, choose the design source.";
  case "DESIGN_CONSULTATION":return l.design_readiness==="ReadyForQuotation"?"":"To move to Proposal / Quotation, design readiness must be Ready for quotation.";
  case "PROPOSAL_QUOTATION":return "Closed Won is set automatically when a linked order's deposit is confirmed. Contract signing keeps the lead here.";
  default:return "";
 }
}

export function SalesPipeline(){
 const[data,setData]=useState<Pipeline>(),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const tabsRef=useRef<HTMLDivElement>(null);
 const[view,setView]=useState<"board"|"list">("board"),[tab,setTab]=useState<"b2b"|"b2b2c"|"unclassified">("b2b"),[search,setSearch]=useState(""),[stage,setStage]=useState(""),[owner,setOwner]=useState(""),[awaiting,setAwaiting]=useState(false),[dueMissing,setDueMissing]=useState(false),[page,setPage]=useState(1);
 useGlidingInk(tabsRef,[tab,data?.model_counts]);
 const[openLead,setOpenLead]=useState<string|null>(null),[assignFor,setAssignFor]=useState<Lead[]|null>(null),[lostFor,setLostFor]=useState<Lead|null>(null),[selected,setSelected]=useState<string[]>([]),[customer,setCustomer]=useState("");
 const keys=useRef(new Map<string,string>()),dragged=useRef<Lead|null>(null),ready=useRef(false);

 const load=useCallback(async(nextPage=1)=>{
  const p=new URLSearchParams({model:TABS.find(t=>t.key===tab)!.model,page:String(nextPage),page_size:view==="board"?"100":"20"});
  if(search.trim())p.set("q",search.trim());if(owner)p.set("owner",owner);if(awaiting)p.set("awaiting","1");if(dueMissing)p.set("due_missing","1");if(view==="list"&&stage)p.set("stage",stage);
  const r=await fetch(`/api/sales/pipeline?${p}`,{cache:"no-store"}),b=await r.json();
  if(r.status===401){signIn();return;}
  if(!r.ok)throw new Error(`${b.error.message} · ${b.error.request_id}`);
  setData(b);setPage(nextPage);setSelected([]);
 },[tab,view,search,owner,awaiting,dueMissing,stage]);
 const reload=useCallback(()=>{void load(page).catch(e=>setError(e.message));},[load,page]);

 // Route state (S27 §0): model, view and open lead survive refresh and back.
 // Read the URL once: dev StrictMode re-runs effects after the sync below has already rewritten it.
 const initial=useRef<URLSearchParams|null>(null);
 useEffect(()=>{const q=initial.current??=new URLSearchParams(location.search),v=q.get("view"),m=q.get("model"),l=q.get("lead");
  if(v==="board"||v==="list")setView(v);if(m==="b2b"||m==="b2b2c"||m==="unclassified")setTab(m);if(l)setOpenLead(l);ready.current=true;},[]);
 useEffect(()=>{if(!ready.current)return;const t=setTimeout(()=>{void load(1).catch(e=>setError(e.message));},search?350:0);return()=>clearTimeout(t);},[load,search]);
 useEffect(()=>{if(!ready.current)return;const u=new URL(location.href);u.searchParams.set("model",tab);u.searchParams.set("view",view);if(openLead)u.searchParams.set("lead",openLead);else u.searchParams.delete("lead");history.replaceState(null,"",u);},[tab,view,openLead]);
 useEffect(()=>{window.addEventListener("pipeline:refresh",reload);return()=>window.removeEventListener("pipeline:refresh",reload);},[reload]);

 const command:Command=async body=>{
  setBusy(true);setError("");const payload=JSON.stringify(body);let key=keys.current.get(payload);if(!key){key=crypto.randomUUID();keys.current.set(payload,key);}
  try{const r=await fetch("/api/sales/pipeline",{method:"POST",headers:{"content-type":"application/json","idempotency-key":key},body:payload}),b=await r.json();
   if(!r.ok){if(r.status===401){signIn();return false;}if(r.status===409)await load(page);throw new Error(`${b.error.message} · ${b.error.request_id}`);}
   await load(page);window.dispatchEvent(new Event("lead:refresh"));return true;}
  catch(e){setError((e as Error).message);return false;}finally{setBusy(false);}
 };
 /** Drag-and-drop and the keyboard Stage menu share this one path (acceptance 28). */
 async function move(l:Lead,target:string){
  if(target===l.pipeline_stage)return;
  if(target==="CLOSED_WON"){setError("Closed Won is set automatically when the deposit is confirmed.");return;}
  if(l.pipeline_stage==="LEAD_IN"&&target==="ASSIGNED"){setAssignFor([l]);return;}
  if(target==="CLOSED_LOST"){setLostFor(l);return;}
  if(!targets(l,!!data?.can_assign).includes(target)){setError("Leads cannot be moved back or to that stage.");return;}
  if(target==="DESIGN_CONSULTATION"&&l.customer_model!=="ResellerShop"){setOpenLead(l.consultation_id);setNotice("Choose the design source in the lead panel to start Design & Spec Alignment.");return;}
  const ok=await command({action:"stage",consultation_id:l.consultation_id,expected_version:Number(l.version),target_stage:target,fields:target==="DESIGN_CONSULTATION"?{design_source:"CustomerProvided"}:{}});
  if(ok)setNotice(`${l.full_name} moved to ${STAGE_LABEL[target]}.`);
 }
 const admin=!!data?.can_assign,columns=admin?STAGES:STAGES.slice(1),tabs=admin?TABS:TABS.slice(0,2);
 const leadIn=data?.leads.filter(l=>l.pipeline_stage==="LEAD_IN")??[];
 const filtered=!!(search||owner||awaiting||dueMissing||stage);

 return <div className="sales-pipeline-content">
  <div className="sales-pipeline-header"><div><p className="admin-eyebrow">CRM / Sales</p><h1>Sales pipeline</h1><p>{admin?"Assign, classify and move every lead. Design work stays in the Design Workspace.":"Your assigned leads from Assigned to Closed."}</p></div>
   <ViewSwitch value={view==="board"?"board":"table"} options={["table","board"]} onChange={v=>setView(v==="board"?"board":"list")}/></div>
  <div ref={tabsRef} className="pipeline-tabs" role="tablist" aria-label="Customer model">{tabs.map(t=><button key={t.key} role="tab" aria-selected={tab===t.key} onClick={()=>setTab(t.key)}>{t.label} <span>{data?.model_counts?.[t.model]??"…"}</span></button>)}</div>
  <p className="visually-hidden" aria-live="polite">{notice}</p>
  {notice&&<p className="pipeline-notice" role="status">{notice} <button type="button" className="pipeline-link" onClick={()=>setNotice("")}>Dismiss</button></p>}
  {error&&<p className="pipeline-error" role="alert">{error}</p>}
  <form className="pipeline-filters data-filters tb-toolbar" onSubmit={e=>{e.preventDefault();void load(1).catch(x=>setError(x.message));}}>
   <label className="tb-search"><span className="tb-label">Search</span><input type="search" maxLength={100} placeholder="Customer name or email" value={search} onChange={e=>setSearch(e.target.value)}/></label>
   {view==="list"&&<label className="tb-chip tb-ico-flag"><span className="tb-label">Stage</span><select value={stage} onChange={e=>setStage(e.target.value)}><option value="">All stages</option>{columns.map(s=><option key={s} value={s}>{STAGE_LABEL[s]}</option>)}</select></label>}
   {admin&&<label className="tb-chip tb-ico-users"><span className="tb-label">Owner</span><select value={owner} onChange={e=>setOwner(e.target.value)}><option value="">All owners</option>{data?.sales.map(s=><option key={s.user_id} value={s.user_id}>{s.full_name}</option>)}</select></label>}
   <label className="tb-toggle" title="Design request awaiting assessment"><input type="checkbox" checked={awaiting} onChange={e=>setAwaiting(e.target.checked)}/><span>Awaiting assessment</span></label>
   <label className="tb-toggle" title="Committed due date missing"><input type="checkbox" checked={dueMissing} onChange={e=>setDueMissing(e.target.checked)}/><span>Due date missing</span></label>
   <button type="button" className="filter-clear" disabled={busy||!filtered} onClick={()=>{setSearch("");setStage("");setOwner("");setAwaiting(false);setDueMissing(false);}}>Clear filters</button>
  </form>
  {admin&&data&&data.customers.length>0&&<form className="pipeline-add" onSubmit={e=>{e.preventDefault();void command({action:"create",customer_id:customer}).then(ok=>{if(ok){setCustomer("");setNotice("Lead added to Lead In.");}});}}>
   <label>+ Add lead for a customer with a design request<select required value={customer} onChange={e=>setCustomer(e.target.value)}><option value="">Choose customer</option>{data.customers.map(c=><option key={c.user_id} value={c.user_id}>{c.full_name}</option>)}</select></label><button disabled={busy||!customer}>Add to Lead In</button></form>}
  {!data?<p role="status">Loading pipeline…</p>:view==="board"?
   <div className="pipeline-board">{columns.map(s=>{const leads=data.leads.filter(x=>x.pipeline_stage===s);
    return <section key={s} className={`pipeline-column stage-${s.toLowerCase()}`} aria-label={`${STAGE_LABEL[s]}, ${leads.length} leads`}
      onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const l=dragged.current;dragged.current=null;if(l)void move(l,s);}}>
     <h2><span>{STAGE_LABEL[s]}{s==="LEAD_IN"&&<small className="pipeline-chip">Admin</small>}{s==="CLOSED_WON"&&<small className="pipeline-chip">Auto</small>}</span><span>{leads.length}</span></h2>
     {leads.map(l=><LeadCard key={l.consultation_id} lead={l} admin={admin} busy={busy} onOpen={()=>setOpenLead(l.consultation_id)} onMove={t=>void move(l,t)} onDrag={()=>{dragged.current=l;}}/>)}
     {!leads.length&&<p className="pipeline-empty">{s==="LEAD_IN"?"All leads are assigned":"No leads in this stage"}</p>}
    </section>;})}</div>
  :<>
   {admin&&selected.length>0&&<div className="pipeline-bulk" role="region" aria-label="Bulk assignment">{selected.length} Lead In lead{selected.length>1?"s":""} selected <button type="button" onClick={()=>setAssignFor(data.leads.filter(l=>selected.includes(l.consultation_id)))}>Assign to Sales</button><button type="button" className="is-secondary" onClick={()=>setSelected([])}>Clear</button></div>}
   <div className="pipeline-table-wrap"><table className="pipeline-table" data-cards><thead><tr>
    {admin&&<th scope="col"><input type="checkbox" aria-label="Select all Lead In rows" disabled={!leadIn.length} checked={!!leadIn.length&&selected.length===leadIn.length} onChange={e=>setSelected(e.target.checked?leadIn.map(l=>l.consultation_id):[])}/></th>}
    {["Lead","Stage","Assignee","Requested deadline","Design requests","Last activity"].map(h=><th key={h} scope="col">{h}</th>)}<th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
    <tbody>{data.leads.map(l=><tr key={l.consultation_id}>
     {admin&&<td>{l.pipeline_stage==="LEAD_IN"&&<input type="checkbox" aria-label={`Select ${l.full_name}`} checked={selected.includes(l.consultation_id)} onChange={e=>setSelected(x=>e.target.checked?[...x,l.consultation_id]:x.filter(i=>i!==l.consultation_id))}/>}</td>}
     <td><button type="button" className="pipeline-link" onClick={()=>setOpenLead(l.consultation_id)}>{l.full_name}</button><small>{l.email}</small>{l.requirement_summary&&<small>{l.requirement_summary}</small>}</td>
     <td><span className={`pipeline-stage stage-${l.pipeline_stage.toLowerCase()}`}>{STAGE_LABEL[l.pipeline_stage]}</span>{l.lost_reason&&<small>{LOST[l.lost_reason]}</small>}</td>
     <td>{l.owner_name??"—"}</td><td>{day(l.requested_deadline)}</td>
     <td><RequestBadge awaiting={l.requests_awaiting_assessment??0} total={l.request_count??0} missing={l.requests_due_missing??0} overdue={l.requests_overdue??0}/>{!l.request_count&&"—"}</td>
     <td>{when(l.last_activity_at)}</td>
     <td className="data-table-menu"><RowMenu><button type="button" onClick={()=>setOpenLead(l.consultation_id)}>View details</button>
      {admin&&l.customer_model&&!closed(l.pipeline_stage)&&<button type="button" onClick={()=>setAssignFor([l])}>{l.owner_staff_id?"Reassign":"Assign"}</button>}
      {targets(l,admin).filter(t=>t!=="ASSIGNED").map(t=><button type="button" key={t} onClick={()=>void move(l,t)}>{t==="CLOSED_LOST"?"Mark as lost":closed(l.pipeline_stage)?`Reopen to ${STAGE_LABEL[t]}`:`Move to ${STAGE_LABEL[t]}`}</button>)}</RowMenu></td>
    </tr>)}
    {!data.leads.length&&<tr><td colSpan={admin?8:7}>{filtered?"No leads match these filters.":"No leads in your scope."}</td></tr>}</tbody></table></div>
   <TableFooter page={page} pageSize={data.page_size} total={data.total} busy={busy} onPage={p=>void load(p).catch(e=>setError(e.message))}/>
  </>}
  {assignFor&&data&&<AssignDialog leads={assignFor} sales={data.sales} command={command} onClose={()=>setAssignFor(null)}/>}
  {lostFor&&<LostDialog lead={lostFor} command={command} onClose={()=>setLostFor(null)}/>}
  {openLead&&<LeadPanel id={openLead} admin={admin} command={command} busy={busy} onMove={move} onAssign={l=>setAssignFor([l])} onClose={()=>setOpenLead(null)}/>}
 </div>;
}

function LeadCard({lead,admin,busy,onOpen,onMove,onDrag}:{lead:Lead;admin:boolean;busy:boolean;onOpen:()=>void;onMove:(t:string)=>void;onDrag:()=>void}){
 const[target,setTarget]=useState(""),moves=targets(lead,admin),badge=lead.requests_overdue?"Overdue":lead.design_readiness==="ReadyForQuotation"?"Design ready":lead.design_source==="DonySupportRequired"?"Dony design":lead.design_source==="CustomerProvided"?"Customer design":"";
 return <article className="pipeline-lead-card" draggable={moves.length>0} onDragStart={onDrag}>
  <h3><button type="button" className="pipeline-link" onClick={onOpen}>{lead.full_name}</button></h3>
  <p className="pipeline-card-meta">{modelLabel(lead.customer_model)}{lead.email?` · ${lead.email}`:""}</p>
  {lead.requirement_summary&&<p>{lead.requirement_summary}</p>}
  <div className="pipeline-card-tags">{badge&&<span className={`pipeline-badge${badge==="Overdue"?" is-overdue":""}`}>{badge}</span>}<RequestBadge awaiting={lead.requests_awaiting_assessment??0} total={lead.request_count??0} missing={lead.requests_due_missing??0} overdue={0}/></div>
  <p className="pipeline-card-owner">{lead.pipeline_stage==="LEAD_IN"?`Waiting since ${when(lead.stage_entered_at)}`:`Owner: ${lead.owner_name??"—"}`}{lead.lost_reason?` · ${LOST[lead.lost_reason]}`:""}</p>
  {lead.pipeline_stage==="LEAD_IN"&&admin&&<button type="button" disabled={busy||!lead.customer_model} title={lead.customer_model?undefined:"Classify the lead first"} onClick={()=>onMove("ASSIGNED")}>Assign</button>}
  {moves.length>0&&<form className="pipeline-move" onSubmit={e=>{e.preventDefault();if(target)onMove(target);setTarget("");}}>
   <label>Stage<select value={target} onChange={e=>setTarget(e.target.value)} aria-label={`Move ${lead.full_name}`}><option value="">Move to…</option>{moves.map(t=><option key={t} value={t}>{closed(lead.pipeline_stage)?`Reopen: ${STAGE_LABEL[t]}`:STAGE_LABEL[t]}</option>)}</select></label><button disabled={busy||!target}>Move</button></form>}
 </article>;
}

/** S27 §3.8/3.9 assign and bulk assign: one Sales for all, each lead commits on its own with its own version and key. */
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
function LeadPanel({id,admin,command,busy,onMove,onAssign,onClose}:{id:string;admin:boolean;command:Command;busy:boolean;onMove:(l:Lead,t:string)=>Promise<void>;onAssign:(l:Lead)=>void;onClose:()=>void}){
 const[detail,setDetail]=useState<Detail>(),[error,setError]=useState(""),[tab,setTab]=useState<"activity"|"design"|"notes"|"reviews">("activity");
 const tabsRef=useRef<HTMLDivElement>(null);useGlidingInk(tabsRef,[tab,detail]);
 const fetchDetail=useCallback(async()=>{const r=await fetch(`/api/sales/pipeline/${id}`,{cache:"no-store"}),b=await r.json();if(r.status===401){signIn();return;}if(!r.ok){setDetail(undefined);setError(r.status===404?"This lead is not in your scope (it may have been reassigned). Close this panel to continue.":`${b.error.message}`);return;}setDetail(b);setError("");},[id]);
 useEffect(()=>{void fetchDetail();const f=()=>void fetchDetail();window.addEventListener("lead:refresh",f);return()=>window.removeEventListener("lead:refresh",f);},[fetchDetail]);
 // Unsaved work: any form in the panel the user typed in and has not saved yet. Closing (X, Escape or a click outside)
 // with unsaved work asks in a centred dialog: save and exit, or exit without saving.
 const panelRef=useRef<HTMLElement>(null),confirmRef=useRef<HTMLDialogElement>(null),dirty=useRef(new Set<HTMLFormElement>()),submitting=useRef<HTMLFormElement|null>(null),inflight=useRef<Promise<boolean>[]>([]);
 const[saving,setSaving]=useState(false),[saveError,setSaveError]=useState("");
 const unsaved=()=>[...dirty.current].filter(f=>f.isConnected);
 const requestClose=useCallback(()=>{if(!unsaved().length){onClose();return;}setSaveError("");confirmRef.current?.showModal();},[onClose]);
 useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!document.querySelector("dialog[open]"))requestClose();};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k);},[requestClose]);
 // Open below the sticky Staff toolbar, which would otherwise cover the header and its close button.
 useEffect(()=>{const fit=()=>{const t=document.querySelector(".staff-toolbar"),p=panelRef.current;if(t&&p)p.style.top=`${Math.max(0,Math.round(t.getBoundingClientRect().bottom))}px`;};fit();window.addEventListener("resize",fit);return()=>window.removeEventListener("resize",fit);},[]);
 useEffect(()=>{const down=(e:PointerEvent)=>{const t=e.target as Element;if(!panelRef.current||panelRef.current.contains(t)||t.closest("dialog"))return;requestClose();};document.addEventListener("pointerdown",down);return()=>document.removeEventListener("pointerdown",down);},[requestClose]);
 const act:Command=async b=>{const form=submitting.current;submitting.current=null;const run=command(b);inflight.current.push(run);const ok=await run;if(ok&&form)dirty.current.delete(form);await fetchDetail();return ok;};
 async function saveAndExit(){
  const forms=unsaved(),invalid=forms.find(f=>!f.checkValidity());
  if(invalid){confirmRef.current?.close();invalid.reportValidity();return;}
  setSaving(true);setSaveError("");inflight.current=[];
  for(const f of forms)f.requestSubmit();
  const results=await Promise.all(inflight.current);setSaving(false);
  if(results.every(Boolean)){confirmRef.current?.close();onClose();}else setSaveError("Some changes could not be saved. Check the message in the panel, or exit without saving.");
 }
 const l=detail?.lead,pending=detail?.reviews.filter(r=>r.status==="Pending").length??0;
 return <aside ref={panelRef} className="pipeline-panel" role="dialog" aria-modal="false" aria-labelledby="lead-panel-title"
  onInput={e=>{const f=(e.target as HTMLInputElement).form;if(f)dirty.current.add(f);}} onChange={e=>{const f=(e.target as HTMLInputElement).form;if(f)dirty.current.add(f);}} onSubmitCapture={e=>{submitting.current=e.target as HTMLFormElement;}}>
  <header><h2 id="lead-panel-title">{l?.full_name??"Lead"}</h2><button type="button" className="pipeline-panel-close" onClick={requestClose} aria-label="Close lead details" title="Close">×</button></header>
  <dialog ref={confirmRef} className="pipeline-dialog pipeline-leave" aria-labelledby="lead-leave-title" onClick={e=>{if(e.target===e.currentTarget&&!saving)e.currentTarget.close();}}>
   <h2 id="lead-leave-title">Save changes before closing?</h2>
   <p>You have unsaved changes in this lead. Save them and close, or close without saving.</p>
   {saveError&&<p className="pipeline-error" role="alert">{saveError}</p>}
   <div className="pipeline-dialog-actions"><button type="button" className="is-secondary" disabled={saving} onClick={()=>{confirmRef.current?.close();onClose();}}>Exit without saving</button><button type="button" disabled={saving} onClick={()=>void saveAndExit()}>{saving?"Saving…":"Save and exit"}</button></div>
  </dialog>
  {error&&<p className="pipeline-error" role="alert">{error}</p>}
  {!l?!error&&<p role="status">Loading lead…</p>:<>
   <ol className="pipeline-path" aria-label="Stage path">{STAGES.slice(1).map(s=><li key={s} aria-current={l.pipeline_stage===s?"step":undefined}>{STAGE_LABEL[s]}</li>)}</ol>
   {l.pipeline_stage==="LEAD_IN"&&<p className="pipeline-hint">Lead In · waiting for assignment by the Sales Admin.</p>}
   {blocked(l)&&<p className="pipeline-hint">{blocked(l)}</p>}
   {l.pipeline_stage==="CLOSED_LOST"&&<p className="pipeline-hint">Lost: {LOST[l.lost_reason??""]??l.lost_reason}{l.lost_note?` — ${l.lost_note}`:""}</p>}
   <StageActions lead={l} admin={admin} busy={busy} command={act} onMove={t=>onMove(l,t)} onAssign={()=>onAssign(l)}/>
   <dl className="pipeline-fields">
    {[["Customer model",modelLabel(l.customer_model)],["Owner",l.owner_name??"—"],["Email",l.email??"—"],["Requirement summary",l.requirement_summary??"—"],["Product interest",l.product_interest??"—"],["Estimated quantity",l.estimated_quantity??"—"],["Requested deadline",day(l.requested_deadline)],["Design source",l.design_source==="DonySupportRequired"?"Dony support required":l.design_source==="CustomerProvided"?"Customer provided":"—"],["Design readiness",l.design_readiness==="ReadyForQuotation"?"Ready for quotation":"Not ready"],["Created",when(l.created_at)]].map(([k,v])=><div key={String(k)}><dt>{k}</dt><dd>{v}</dd></div>)}
   </dl>
   {!closed(l.pipeline_stage)&&<EditLead lead={l} busy={busy} command={act}/>}
   {l.owner_staff_id&&!closed(l.pipeline_stage)&&<LogInteraction lead={l} busy={busy} command={act}/>}
   <div ref={tabsRef} className="pipeline-tabs" role="tablist" aria-label="Lead details">{([["activity","Activity"],["design",`Design (${detail.designs.length} designs · ${detail.design_requests.length} requests)`],["notes","Internal Notes"],["reviews",`Admin Reviews${pending?` (${pending} pending)`:""}`]] as const).map(([k,v])=><button key={k} role="tab" aria-selected={tab===k} onClick={()=>setTab(k)}>{v}</button>)}</div>
   {tab==="activity"&&<ActivityTab items={detail.activity}/>}
   {tab==="design"&&<><LeadDesigns lead={l} designs={detail.designs} linkable={detail.linkable_designs} busy={busy} command={act}/>
    <p><a href={workspaceHref(`/consultant/design-workspace/new?lead=${l.consultation_id}`)}>Start a new design for this lead</a></p>
    <h3>Design requests ({detail.design_requests.length})</h3>
    <LeadRequests requests={detail.design_requests} consultationId={l.consultation_id} admin={admin} classified={!!l.customer_model} owned={!!l.owner_staff_id} onChanged={()=>{void fetchDetail();window.dispatchEvent(new Event("pipeline:refresh"));}} onRequestReview={details=>act({action:"review",consultation_id:l.consultation_id,body:details,request_type:"CommittedDueDateChange"})}/></>}
   {tab==="notes"&&<NotesTab detail={detail} busy={busy} command={act}/>}
   {tab==="reviews"&&<ReviewsTab detail={detail} admin={admin} busy={busy} command={act}/>}
  </>}
 </aside>;
}

function StageActions({lead,admin,busy,command,onMove,onAssign}:{lead:Lead;admin:boolean;busy:boolean;command:Command;onMove:(t:string)=>void;onAssign:()=>void}){
 const[model,setModel]=useState(""),[source,setSource]=useState(lead.customer_model==="ResellerShop"?"CustomerProvided":"");
 const base={consultation_id:lead.consultation_id,expected_version:Number(lead.version)},next=NEXT[lead.pipeline_stage];
 return <div className="pipeline-actions">
  {admin&&!lead.customer_model&&!closed(lead.pipeline_stage)&&<form onSubmit={e=>{e.preventDefault();void command({...base,action:"classify",customer_model:model});}}><label>Classify customer model<select required value={model} onChange={e=>setModel(e.target.value)}><option value="">Choose model</option><option value="BusinessBuyer">Business Buyer</option><option value="ResellerShop">Reseller Shop</option></select></label><button disabled={busy||!model}>Classify</button></form>}
  {admin&&lead.customer_model&&!closed(lead.pipeline_stage)&&<button type="button" disabled={busy} onClick={onAssign}>{lead.owner_staff_id?"Reassign":"Assign & move"}</button>}
  {next&&next!=="DESIGN_CONSULTATION"&&<button type="button" disabled={busy} onClick={()=>onMove(next)}>Move to {STAGE_LABEL[next]}</button>}
  {next==="DESIGN_CONSULTATION"&&<form onSubmit={e=>{e.preventDefault();void command({...base,action:"stage",target_stage:"DESIGN_CONSULTATION",fields:{design_source:source}});}}>
   <label>Design source<select value={source} disabled={lead.customer_model==="ResellerShop"} onChange={e=>setSource(e.target.value)}><option value="">Choose source</option><option value="CustomerProvided">Customer provided</option>{lead.customer_model==="BusinessBuyer"&&<option value="DonySupportRequired">Dony support required</option>}</select></label><button disabled={busy||!source}>Move to Design & Spec Alignment</button></form>}
  {!closed(lead.pipeline_stage)&&(admin||lead.pipeline_stage!=="LEAD_IN")&&<button type="button" className="is-danger" disabled={busy} onClick={()=>onMove("CLOSED_LOST")}>Mark as lost</button>}
  {admin&&closed(lead.pipeline_stage)&&REOPEN.map(t=><button key={t} type="button" className="is-secondary" disabled={busy} onClick={()=>onMove(t)}>Reopen to {STAGE_LABEL[t]}</button>)}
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
