"use client";
import {Icon} from "@weavelink/auth/icon";
import {CaseDialog,CaseTabs,EditText,initialTab,Properties,StageTrack,type OrderSlots,type Step} from "./case-parts";
import {QuoteHistory,useQuoteRequests} from "./quote-cards";
import {BOARD,nextStep,place,type StepFacts} from "../../../lib/pipeline-card";
import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import {useCallback,useEffect,useRef,useState,type ReactNode} from "react";
import { LeadRequests, type LeadRequest ,ComplexityCell } from "./lead-requests";
import { contactTimes } from "../../../../../../packages/domain/design/request";
import { avatarColour, initials } from "../../../lib/pipeline-card";
import { LeadDesigns, type LeadDesign } from "./lead-designs";

// S27 (Sales Admin) and S28 (Sales) share this screen: one pipeline, the server decides scope and permissions.
export type Lead={consultation_id:string;customer_id:string;full_name:string;email?:string;customer_model:string|null;pipeline_stage:string;owner_staff_id:string|null;owner_name?:string|null;version:number;
 requirement_summary?:string|null;product_interest?:string|null;estimated_quantity?:number|null;requested_deadline?:string|null;design_source?:string|null;design_readiness?:string|null;lost_reason?:string|null;lost_note?:string|null;
 created_at?:string;stage_entered_at?:string;design_checklist?:Record<string,boolean>;technical_adjustment_required?:boolean;technical_adjustment_reason?:string|null;ready_marked_at?:string|null;ready_marked_by_name?:string|null;source?:string|null;organization_name?:string|null;contact_title?:string|null;contact_phone?:string|null;last_activity_at?:string;request_count?:number;requests_awaiting_assessment?:number;requests_due_missing?:number;requests_overdue?:number};
export type Sales={user_id:string;full_name:string;email?:string;open_leads?:number};
type Detail={lead:Lead;design_requests:LeadRequest[];designs:LeadDesign[];linkable_designs:{design_id:string;name:string|null;current_version:number;status:string}[];notes:{note_id:string;body:string;pinned:boolean;created_at:string;author_name:string|null}[];
 reviews:{review_id:string;request_type:string;details:string;status:string;decision_note:string|null;created_at:string;decided_at:string|null;requester_name:string|null;decider_name:string|null}[];
 interactions:{interaction_id:string;occurred_at:string;channel:string;summary:string;author_name:string|null}[];activity?:{at:string;kind:string;actor:string|null;text:string}[]};
export type Command=(b:Record<string,unknown>)=>Promise<boolean>;

const STAGE_LABEL:Record<string,string>={QUALIFIED:"Qualified",LEAD_IN:"Lead In",ASSIGNED:"Assigned",CONTACTED:"Contacted",DESIGN_CONSULTATION:"Design & Spec Alignment",PROPOSAL_QUOTATION:"Proposal / Quotation",SAMPLE_CONTRACT:"Sample & Contract",CLOSED_WON:"Closed Won",CLOSED_LOST:"Closed Lost"};
const NEXT:Record<string,string>={ASSIGNED:"CONTACTED",CONTACTED:"DESIGN_CONSULTATION",DESIGN_CONSULTATION:"PROPOSAL_QUOTATION"};
const REOPEN=["CONTACTED","DESIGN_CONSULTATION","PROPOSAL_QUOTATION"];
const LOST:Record<string,string>={PriceNotAccepted:"Price not accepted",BelowMOQ:"Below MOQ",DeadlineNotFeasible:"Deadline not feasible",ChoseAnotherSupplier:"Chose another supplier",NoResponse:"No response",RequirementsChanged:"Requirements changed",Duplicate:"Duplicate",Other:"Other"};
const SOURCE_LABEL:Record<string,string>={Hotline:"Hotline",Zalo:"Zalo",Facebook:"Facebook",Referral:"Referral",WalkIn:"Walk-in",Other:"Other"};
type Facts=StepFacts&{phone?:string;contact_title?:string;account_pending?:boolean};
const closed=(s:string)=>s==="CLOSED_WON"||s==="CLOSED_LOST";
const modelLabel=(v:string|null|undefined)=>v==="BusinessBuyer"?"Business Buyer":v==="ResellerShop"?"Reseller Shop":v==="Individual"?"Individual (B2C)":"Unclassified";
const when=(t?:string|null)=>t?new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
const day=(t?:string|null)=>t?new Date(`${t.slice(0,10)}T00:00:00+07:00`).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
let redirectingToLogin=false;
/** Expired session: sign in again and return to this exact board/lead (the login API validates return_to). */
export function signInAfterExpiry(unsaved=false){
 // Both case and lead refreshes can detect logout before the inline editor submits.
 if(redirectingToLogin)return;
 redirectingToLogin=true;
 window.addEventListener("pageshow",()=>{redirectingToLogin=false;},{once:true});
 const hasDraft=document.querySelector('[data-unsaved-lead-edit="true"]');
 const params=new URLSearchParams({return_to:location.pathname+location.search,reason:unsaved||hasDraft?"unsaved":"expired"});
 location.assign(`/staff/login?${params}`);
}
/** Stages where Sales works the customer by hand (the later ones follow the order). */

/** Moves a lead may take from here; the server re-checks every gate (S27 TR-01..TR-09). */
function targets(l:Lead,admin:boolean){
 if(l.pipeline_stage==="LEAD_IN")return admin?["ASSIGNED","CLOSED_LOST"]:[];
 if(closed(l.pipeline_stage))return admin?REOPEN:[];
 return [NEXT[l.pipeline_stage],"CLOSED_LOST"].filter(Boolean);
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
   if(r.status===401){signInAfterExpiry(true);return false;}
   const b=await r.json();
   if(!r.ok){if(r.status===409)window.dispatchEvent(new Event("lead:refresh"));throw Error(b.error.message);}
   window.dispatchEvent(new Event("lead:refresh"));return true;
  }catch(e){setError(e instanceof Error?e.message:"Could not save the case.");return false;}
  finally{setBusy(false);}
 };
 return {command,busy,error,setError};
}

export function SalesCaseCrm({id,requestId,salesView,admin,converted,header,order,facts,column}:{
 id:string;requestId:string|null;salesView:boolean;admin:boolean;converted:boolean;header:ReactNode;order:OrderSlots|null;facts:Facts;column:string;
}){
 const {command,busy,error,setError}=useLeadCommand(salesView);
 const [lostFor,setLostFor]=useState<Lead|null>(null);
 const [sales,setSales]=useState<Sales[]>([]);
 const scope=salesView?"?scope=sales":"";
 useEffect(()=>{
  if(!admin)return;
  const controller=new AbortController();
  fetch("/api/sales/pipeline?page_size=1",{signal:controller.signal,cache:"no-store"})
   .then(async r=>{if(!r.ok)throw Error("Could not load available Sales staff.");setSales((await r.json()).sales);})
   .catch(e=>{if(!controller.signal.aborted)setError(e.message);});
  return ()=>controller.abort();
 },[admin]);
 async function move(lead:Lead,stage:string,fields:Record<string,unknown>={}){
  if(stage==="CLOSED_LOST"){setLostFor(lead);return;}
  if(!targets(lead,admin).includes(stage))return;
  await command({action:"stage",consultation_id:id,expected_version:Number(lead.version),target_stage:stage,fields});
 }
 return <>
  {error&&<p className="pipeline-error" role="alert">{error}</p>}
  <LeadPanel facts={facts} column={column} id={id} requestId={requestId} salesView={salesView} admin={admin} converted={converted} header={header} order={order} command={command} busy={busy} onMove={move} sales={sales}/>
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
   <button type="button" className="assign-x" aria-label="Close" onClick={()=>ref.current?.close()}><Icon name="close" /></button></header>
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

/** S27 §3.10–3.12: the case page. Facts are edited where they are shown, the stage bar moves the lead, activity is on the right. */
function LeadPanel({id,requestId,salesView,admin,converted,header,order,facts,column,command,busy,onMove,sales}:{
 id:string;requestId:string|null;salesView:boolean;admin:boolean;converted:boolean;header:ReactNode;order:OrderSlots|null;command:Command;busy:boolean;facts:Facts;column:string;sales:Sales[];
 onMove:(l:Lead,t:string,f?:Record<string,unknown>)=>Promise<void>;
}){
 const[detail,setDetail]=useState<Detail>(),[error,setError]=useState("");
 const[side,setSide]=useState<"all"|"talk"|"notes">("all"),[more,setMore]=useState(false),[route,setRoute]=useState(false),[popup,setPopup]=useState<{step?:Step}|null>(null);
 const{quotes,canPrice,reload}=useQuoteRequests();
 const latest=useRef(0);
 const fetchDetail=useCallback(async()=>{const run=++latest.current,r=await fetch(`/api/sales/pipeline/${id}${salesView?"?scope=sales":""}`,{cache:"no-store"});if(r.status===401){if(run===latest.current)signInAfterExpiry();return;}const b=await r.json();if(run!==latest.current)return;if(!r.ok){if(r.status<500)setDetail(undefined);setError(r.status===404?"This lead is not in your scope (it may have been reassigned). Close this panel to continue.":`${b.error.message}`);return;}setError("");setDetail(b);},[id,salesView]);
 useEffect(()=>{const f=()=>void fetchDetail().catch(()=>{});f();window.addEventListener("lead:refresh",f);return()=>window.removeEventListener("lead:refresh",f);},[fetchDetail]);
 const act:Command=async body=>{const ok=await command(body);if(ok)await fetchDetail();return ok;};
 const l=detail?.lead;
 if(!l)return <section className="pipeline-case-crm"><div className="cd-top">{header}</div>{error?<p className="pipeline-error" role="alert">{error}</p>:<p role="status">Loading lead…</p>}</section>;
 const requests=detail.design_requests.filter(r=>!requestId||r.request_id===requestId),designs=detail.designs.filter(d=>!requestId||d.request_id===requestId),request=requests[0];
 const shut=closed(l.pipeline_stage),editable=!shut&&(admin||l.pipeline_stage!=="LEAD_IN"),base={consultation_id:l.consultation_id,expected_version:Number(l.version)};
 const phone=l.contact_phone??request?.contact_phone??facts.phone??order?.phone??"",company=l.organization_name??request?.company_name??"",position=l.contact_title??facts.contact_title??"";
 // The four profile fields are saved together: the server replaces all of them.
 const saveProfile=(key:string,value:string)=>act({...base,action:"edit",fields:{requirement_summary:l.requirement_summary??"",product_interest:l.product_interest??"",estimated_quantity:l.estimated_quantity??null,requested_deadline:l.requested_deadline?.slice(0,10)??"",[key]:key==="estimated_quantity"?(value?Number(value):null):value}});
 const saveContact=(key:string,value:string)=>act({...base,action:"edit_contact",fields:{[key]:value}});

 const reopen=l.pipeline_stage==="CLOSED_LOST"&&admin;
 const complete=!!(l.product_interest&&l.estimated_quantity&&l.requested_deadline);
 // The bar follows the order, like the board: its lead is already Closed Won from the deposit on.
 const stage=facts.order_id||l.pipeline_stage==="CLOSED_WON"?place(facts).col:column,at=stage==="lost"?-1:stage==="lead"?(l.pipeline_stage==="CONTACTED"?1:0):BOARD.findIndex(c=>c.key===stage)+1;
 const follows="This step follows the order; it moves by itself.";
 const step=(label:string,i:number,need:string,run:()=>void):Step=>({label,state:i<at?"done":i===at?"now":"todo",
  run:converted?undefined:reopen&&i>=1&&i<=3?run:!shut&&!need?run:undefined,why:converted?follows:need});
 const contactNeed=l.pipeline_stage==="LEAD_IN"?"Choose the Sales in charge first.":l.pipeline_stage!=="ASSIGNED"?"Cards only move forward.":!detail.interactions.length?"Log the call or message on the right first, then click this step.":"";
 const designNeed=l.pipeline_stage!=="CONTACTED"?"The customer has to be contacted first.":!complete?"Fill in the product, quantity and wanted date first.":"";
 const inScope=designs.filter(d=>d.design_scope==="InScope");
 const gaps=[l.design_source!=="CustomerProvided"&&!inScope.length&&"No design is in scope yet.",inScope.some(d=>!d.orderable)&&"A design in scope is not approved yet.",l.technical_adjustment_required&&"A technical adjustment is still required."].filter(Boolean) as string[];
 const quoteNeed=l.pipeline_stage!=="DESIGN_CONSULTATION"?"The design has to be agreed first.":gaps[0]??"";
 const toQuote=async()=>{if(l.design_readiness==="ReadyForQuotation")return onMove(l,"PROPOSAL_QUOTATION");if(await act({...base,action:"mark_ready"}))await onMove({...l,version:Number(l.version)+1},"PROPOSAL_QUOTATION");};
 const steps:Step[]=[
  step("Not contacted",0,"Cards only move forward.",()=>{}),
  step("Contacted",1,contactNeed,()=>void onMove(l,"CONTACTED")),
  step("Design",2,designNeed,()=>{if(reopen)void onMove(l,"DESIGN_CONSULTATION");else setRoute(true);}),
  step("Quotation",3,quoteNeed,()=>void toQuote()),
  step("Contract & deposit",4,follows,()=>{}),step("Production and delivery",5,follows,()=>{}),step("Completed",6,follows,()=>{})];
 steps[0]!.run=undefined;for(const s of steps.slice(4))s.run=undefined;

 const owner=admin&&!shut&&l.customer_model
  ?<select className="cd-select" aria-label="Sales in charge" disabled={busy||!sales.length} value="" onChange={e=>{if(e.target.value)void act({...base,action:"assign",sales_user_id:e.target.value});}}>
    <option value="">{l.owner_name??"Choose a Sales"}</option>{sales.filter(s=>s.full_name!==l.owner_name).map(s=><option key={s.user_id} value={s.user_id}>{s.full_name}</option>)}</select>
  :l.owner_name;
 const model=admin&&!shut&&!l.customer_model
  ?<select className="cd-select" aria-label="Customer model" disabled={busy} value="" onChange={e=>{if(e.target.value)void act({...base,action:"classify",customer_model:e.target.value});}}><option value="">Choose model</option><option value="BusinessBuyer">Business Buyer</option><option value="Individual">Individual (B2C)</option></select>
  :modelLabel(l.customer_model);
 const next=nextStep(facts);
 const deal:[string,ReactNode,boolean?][]=[
  ["Sales in charge",owner],
  ["Product interest",order?.product??<EditText label="product" value={l.product_interest??""} disabled={!editable} onSave={v=>saveProfile("product_interest",v)}/>],
  ["Quantity",order?.quantity??<EditText label="quantity" type="number" value={l.estimated_quantity?String(l.estimated_quantity):""} disabled={!editable} onSave={v=>saveProfile("estimated_quantity",v)}/>],
  ["Requested deadline",<EditText label="wanted date" type="date" value={l.requested_deadline?.slice(0,10)??""} display={l.requested_deadline?day(l.requested_deadline):undefined} disabled={!editable} onSave={v=>saveProfile("requested_deadline",v)}/>],];
 const people:[string,ReactNode,boolean?][]=[["Contact person",l.full_name],["Customer model",model],
  ...(order?.buyerName&&order.buyerName!==l.full_name?[["Name on the order",order.buyerName] as [string,ReactNode]]:[]),
  ["Phone / Zalo",<EditText label="phone" value={phone} disabled={!editable} onSave={v=>saveContact("contact_phone",v)}/>],["Email",request?.contact_email??l.email]];
 const moreDeal:[string,ReactNode,boolean?][]=[
  ["Source",editable?<select className="cd-select" aria-label="Source" disabled={busy} value={l.source??""} onChange={e=>void saveContact("source",e.target.value)}><option value="">—</option>{Object.entries(SOURCE_LABEL).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>:l.source?SOURCE_LABEL[l.source]??l.source:null],
  ["Call at",request?.preferred_contact_time?contactTimes[request.preferred_contact_time]:null]];
 const morePeople:[string,ReactNode,boolean?][]=[
  ["Company",<EditText label="company" value={company} disabled={!editable} onSave={v=>saveContact("organization_name",v)}/>],
  ["Position",<EditText label="position" value={position} disabled={!editable} onSave={v=>saveContact("contact_title",v)}/>]];

 // Design service belongs to one order: an order shows only the request its design came from.
 const usedDesign=order?designs.find(d=>d.versions.some(v=>v.design_version_id===order.designVersion)):undefined;
 const serviceRequests=order?requests.filter(r=>r.request_id===usedDesign?.request_id):requests;
 const work=<LeadDesigns lead={l} designs={designs} requests={serviceRequests} busy={busy} command={act} editable={editable}
  empty={order?"This order does not use design service.":"The customer has not asked for design service."}
  complexity={r=><ComplexityCell r={r} stage={l.pipeline_stage} may={admin||salesView} classified={!!l.customer_model} owned={!!l.owner_staff_id} onDone={()=>{void fetchDetail();window.dispatchEvent(new Event("pipeline:refresh"));}}/>}
  requestCard={r=><LeadRequests showState={!requestId} stage={l.pipeline_stage} requests={[r]} consultationId={l.consultation_id} admin={admin} assessor={salesView} classified={!!l.customer_model} owned={!!l.owner_staff_id} onChanged={()=>{void fetchDetail();window.dispatchEvent(new Event("pipeline:refresh"));}}/>}/>;

 const feed=[...(detail.activity??[]).map(e=>({at:e.at,actor:e.actor??"System",text:e.text})),...(order?.history??[])].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
 const lines=(items:{at:string;actor:string;text:string}[])=>items.length?<ul className="cd-feed">{items.map((e,i)=><li key={i}><time>{when(e.at)}</time><b>{e.actor}</b><p>{e.text.replace(/\b[A-Z]+(_[A-Z]+)+\b|\b(ASSIGNED|CONTACTED|QUALIFIED)\b/g,code=>STAGE_LABEL[code]??code)}</p></li>)}</ul>:<p className="cd-empty">No activity yet.</p>;
 const kinds:["all"|"talk"|"notes",string][]=[["all","All"],["talk",`Interactions (${detail.interactions.length})`],["notes",`Internal Notes (${detail.notes.length})`]];
 const asked=quotes.filter(q=>q.consultation_id===l.consultation_id);
 const content={
  order:order?order.order:<p className="cd-block cd-empty">No order has been placed yet.</p>,
  design:work,
  quote:<QuoteHistory leadId={l.consultation_id} quotes={asked} canPrice={canPrice} onDone={()=>{reload();void fetchDetail();}} orderPrice={order?.quote} orderNumber={order?.number}/>,
  payment:order?.payment,production:order?.production};
 const picked=popup?.step;
 return <section className="pipeline-case-crm case-grid" aria-label="Customer and design history">
  <div className="case-main">
   <div className="cd-top">
    {header}
    <StageTrack steps={steps} onPick={s=>{setRoute(false);setPopup({step:s});}}
     end={order?.end?<span onClick={()=>setPopup({})}>{order.end}</span>:(!shut&&!converted&&editable?<button type="button" className="cd-lost-button" disabled={busy} onClick={()=>void onMove(l,"CLOSED_LOST")}>Not successful</button>:l.pipeline_stage==="CLOSED_LOST"?<span className="cd-lost">Lost</span>:null)}
     note={l.pipeline_stage==="CLOSED_LOST"?<><span>{LOST[l.lost_reason??""]??l.lost_reason}</span>{l.lost_note?` — ${l.lost_note}`:""}</>:undefined}/>
   </div>
   {error&&<p className="pipeline-error" role="alert">{error}</p>}
   {order?.alert}
   {order?.urgent&&<button type="button" className="cd-urgent" onClick={()=>setPopup({})}>{order.urgent} — answer it</button>}
   <section className="cd-facts"><h4>Request</h4><Properties rows={more?[...deal,...moreDeal]:deal}/><h4>Customer</h4><Properties rows={more?[...people,...morePeople]:people}/></section>
   <button type="button" className="cd-more" aria-expanded={more} onClick={()=>setMore(!more)}>{more?"Show fewer fields":"Show all fields"}</button>
   <CaseTabs initial={order?"order":initialTab(column)} content={content} counts={{design:serviceRequests.length,quote:asked.length}}/>
   {popup&&<CaseDialog title="Next step" onClose={()=>setPopup(null)}>
    {next&&<p className="cd-line"><b>{next.label}</b><span className="pipeline-badge">{next.who==="dony"?"Dony's turn":"Customer's turn"}</span></p>}
    {picked&&picked.state!=="now"&&(picked.run
      ?<p className="cd-line"><button type="button" disabled={busy} onClick={()=>{picked.run!();if(picked.label!=="Design")setPopup(null);}}>Move to <span>{picked.label}</span></button></p>
      :picked.why&&!(picked.why===follows&&order?.actionable)&&<p className="cd-empty"><span>{picked.label}</span>: <span>{picked.why}</span></p>)}
    {route&&<div className="cd-route"><b>Who makes the design?</b>
     <button type="button" disabled={busy} onClick={()=>{setRoute(false);setPopup(null);void onMove(l,"DESIGN_CONSULTATION",{design_source:"CustomerProvided"});}}>The customer</button>
     <button type="button" disabled={busy} onClick={()=>{setRoute(false);setPopup(null);void onMove(l,"DESIGN_CONSULTATION",{design_source:"DonySupportRequired"});}}>Dony</button></div>}
    {!order&&l.pipeline_stage==="DESIGN_CONSULTATION"&&gaps.map(g=><p key={g} className="cd-warn" role="alert">{g}</p>)}
    {l.technical_adjustment_required&&editable&&<p className="cd-line"><button type="button" className="is-secondary" disabled={busy} onClick={()=>void act({...base,action:"set_technical",required:false,reason:""})}>Mark as not required</button></p>}
    {order?.action}
   </CaseDialog>}
  </div>
  <aside className="case-side">
   <section className="case-card cd-activity"><h3>Activity</h3>
    <div className="cd-side-tabs" role="group" aria-label="Activity">{kinds.map(([k,v])=><button key={k} type="button" aria-pressed={side===k} onClick={()=>setSide(k)}>{v}</button>)}</div>
    <div className="cd-stream" role="region" aria-label="Activity history" tabIndex={0}>
     {side==="all"&&lines(feed)}
     {side==="talk"&&(detail.interactions.length?<ul className="cd-feed">{detail.interactions.map(x=><li key={x.interaction_id}><time>{when(x.occurred_at)}</time><b>{x.author_name??"—"} · {x.channel}</b><p>{x.summary}</p></li>)}</ul>:<p className="cd-empty">No contact logged yet.</p>)}
     {side==="notes"&&(detail.notes.length?<ul className="cd-feed">{detail.notes.map(n=><li key={n.note_id}><time>{when(n.created_at)}</time><b>{n.author_name}{n.pinned?" · Pinned":""}</b><p>{n.body}</p></li>)}</ul>:<p className="cd-empty">No internal note yet.</p>)}
    </div>
    {side==="talk"&&<TalkForm lead={l} design={column==="design"} busy={busy} command={act}/>}
    {side==="notes"&&<NoteForm lead={l} busy={busy} command={act}/>}
   </section>
  </aside>
 </section>;
}

const nowVn=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,16);
/** Log one contact with the customer: how, when and what was said. */
function TalkForm({lead,design,busy,command}:{lead:Lead;design:boolean;busy:boolean;command:Command}){
 const[channel,setChannel]=useState("Phone"),[at,setAt]=useState(nowVn),[text,setText]=useState("");
 async function send(){
  if(await command({action:"interaction",consultation_id:lead.consultation_id,interaction_type:design?"DesignDiscussion":"General",channel,summary:text.trim(),occurred_at:`${at}:00+07:00`})){setText("");setAt(nowVn());}
 }
 return <form className="cd-composer" onSubmit={e=>{e.preventDefault();void send();}}>
  <div className="cd-kinds" role="group" aria-label="Channel">{["Phone","Zalo","Email","Meeting"].map(k=><button key={k} type="button" aria-pressed={channel===k} onClick={()=>setChannel(k)}>{k}</button>)}</div>
  <label className="cd-when">{channel==="Meeting"?"Meeting time":"Contact time"}<input type="datetime-local" required max={nowVn()} value={at} onChange={e=>setAt(e.target.value)}/></label>
  <textarea aria-label="Message" rows={3} maxLength={5000} placeholder={channel==="Meeting"?"Who attended and what was agreed?":"What was discussed with the customer?"} value={text} onChange={e=>setText(e.target.value)}/>
  <div className="cd-send"><button type="submit" disabled={busy||!text.trim()}>Log contact</button></div>
 </form>;
}
function NoteForm({lead,busy,command}:{lead:Lead;busy:boolean;command:Command}){
 const[text,setText]=useState(""),[pin,setPin]=useState(false);
 return <form className="cd-composer" onSubmit={e=>{e.preventDefault();void command({action:"note",consultation_id:lead.consultation_id,body:text.trim(),pinned:pin}).then(ok=>{if(ok){setText("");setPin(false);}});}}>
  <textarea aria-label="Note" rows={3} maxLength={5000} placeholder="Note for staff only" value={text} onChange={e=>setText(e.target.value)}/>
  <div className="cd-send"><label><input type="checkbox" checked={pin} onChange={e=>setPin(e.target.checked)}/> Pin to top</label><button type="submit" disabled={busy||!text.trim()}>Add note</button></div>
 </form>;
}

const REVIEW_STATUS:Record<string,string>={Pending:"Waiting for Admin",Approved:"Approved",Rejected:"Rejected"};
// Stored as "Request <id> (<uuid>): change … Reason: …" or "Requested: …\nReason: …"; show the two parts without the ids.
function reviewText(details:string){
 const text=details.replace(/^Request [0-9a-f]{8} \([0-9a-f-]{36}\):\s*/i,"").replace(/^Requested:\s*/,""),i=text.search(/Reason:/);
 return i<0?{ask:text.trim(),reason:""}:{ask:text.slice(0,i).trim(),reason:text.slice(i+7).trim()};
}
