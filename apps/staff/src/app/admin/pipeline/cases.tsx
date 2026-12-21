"use client";

import Link from "next/link";
import {useRouter,useSearchParams} from "next/navigation";
import {useEffect,useRef,useState,type ReactNode} from "react";
import type {OrderState} from "../../../../../../packages/domain/orders/model";
import {DateRangeChip,RowMenu,TableFooter} from "../../table-kit";
import {ViewSwitch} from "../../view-switch";
import {StatusBadge} from "../../staff-status-badge";
import {PipelineOrderDetail} from "../orders/[id]/detail";
import {AssignDialog,LostDialog,SalesCaseCrm,useLeadCommand,type Lead,type Sales} from "./pipeline";
import {age,avatarColour,designBadge,initials,noSalesYet} from "../../../lib/pipeline-card";
import {OPEN_PATH,canDrag,dropOn} from "../../../lib/pipeline-move";
import {ORDER_OPTIONS} from "./related-orders";
import {stateLabel} from "./lead-requests";

const stages=[
  ["LEAD_IN","Lead In"],["ASSIGNED","Assigned"],["CONTACTED","Contacted"],
  ["DESIGN_CONSULTATION","Design & Spec Alignment"],["PROPOSAL_QUOTATION","Proposal / Quotation"],
  ["SAMPLE_CONTRACT","Sample & Contract"],["CLOSED_WON","Closed Won"],["CLOSED_LOST","Closed Lost"],
] as const;
const stageLabel:Record<string,string>=Object.fromEntries(stages);
// Reseller Shop was retired on 2026-12-17: its old cases keep their label and stay under All customers, without a tab.
const models=[["","All customers"],["BusinessBuyer","B2B – Business Buyer"],["Individual","B2C – Individual Buyer"],["Unclassified","Unclassified"]] as const;
const orderStatusGroups:readonly [string,readonly OrderState[]][]=[
  ["PROPOSAL_QUOTATION",["AwaitingDigitalApproval","DigitalDesignApproved"]],
  ["SAMPLE_CONTRACT",["SampleInPreparation","SampleShipped","PendingContract","AwaitingDeposit"]],
  ["CLOSED_WON",["Confirmed","InProduction","Shipped","DeliveredAwaitingBalance","Completed"]],
  ["CLOSED_LOST",["Cancelled"]],
];
const filterKeys=["q","order_status","product","from","to","stage","period","owner","awaiting","due_missing"] as const;
type Filters=Partial<Record<typeof filterKeys[number],string>>;
type SalesCase={
  case_id:string;kind:"request"|"order"|"consultation";reference:string;
  order_id:string|null;order_status:OrderState|null;request_id:string|null;request_status:string|null;
  consultation_id:string|null;order_date?:string|null;customer_name:string;owner_name:string|null;product:string|null;stage:string;
  committed_due_at:string|null;can_assign?:boolean;
  merge_status?:"Not Registered"|"Merging"|"Merged";
  customer_model?:string|null;
  // Card facts from the database; absent on older servers, so every one is optional.
  email?:string;phone?:string;version?:number;owner_staff_id?:string|null;requirement_summary?:string|null;requested_deadline?:string|null;
  stage_entered_at?:string;design_source?:string|null;design_readiness?:string|null;design_due_at?:string|null;last_activity_at?:string;request_count?:number;request_states?:Record<string,number>;
};
type Results={cases:SalesCase[];total:number;stage_counts:Record<string,number>;model_counts:Record<string,number>;can_assign?:boolean};
const closedStage=(stage:string)=>stage==="CLOSED_WON"||stage==="CLOSED_LOST";
/** A lead card (not an order) carries the version the assign and lost commands need. */
const asLead=(r:SalesCase):Lead|null=>r.kind==="consultation"&&r.consultation_id&&r.version?{
  consultation_id:r.consultation_id,customer_id:"",full_name:r.customer_name,customer_model:r.customer_model??null,pipeline_stage:r.stage,
  owner_staff_id:r.owner_staff_id??null,owner_name:r.owner_name,version:r.version,requirement_summary:r.requirement_summary,design_source:r.design_source}:null;
const dayText=(t?:string|null)=>t?new Date(`${t.slice(0,10)}T00:00:00+07:00`).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";

function base(salesView:boolean){return salesView?"/consultant/pipeline":"/admin/pipeline";}
function boardParams(params:URLSearchParams){
  const board=new URLSearchParams();
  for(const key of ["view","model","page",...filterKeys]){
    const value=params.get(key);if(value)board.set(key,value);
  }
  return board;
}
async function read(url:string,signal:AbortSignal){
  const r=await fetch(url,{cache:"no-store",signal});
  if(r.status===401){
    location.assign(`/staff/login?return_to=${encodeURIComponent(location.pathname+location.search)}`);
    throw new Error("Please sign in.");
  }
  const data=await r.json();
  if(!r.ok)throw Object.assign(new Error(data.error?.message??"Could not load the case."),{status:r.status});
  return data;
}
const refreshMs=15_000,idleMs=5*60_000;
/** Keeps an open pipeline current with changes made elsewhere: every 15 s while visible, and at once on return to the tab.
 *  Pauses after 5 minutes without input, because each read renews the 30-minute idle session (MFG-01 BR-004). */
function useAutoRefresh(){
  useEffect(()=>{
    let lastInput=Date.now();
    const refresh=()=>window.dispatchEvent(new Event("lead:refresh"));
    const idle=()=>Date.now()-lastInput>=idleMs;
    const input=()=>{const resume=idle();lastInput=Date.now();if(resume)refresh();};
    const visible=()=>{if(!document.hidden){lastInput=Date.now();refresh();}};
    const timer=window.setInterval(()=>{if(!document.hidden&&!idle())refresh();},refreshMs);
    const inputs=["pointermove","pointerdown","keydown","wheel"];
    for(const name of inputs)window.addEventListener(name,input,{passive:true});
    document.addEventListener("visibilitychange",visible);
    return ()=>{
      clearInterval(timer);
      for(const name of inputs)window.removeEventListener(name,input);
      document.removeEventListener("visibilitychange",visible);
    };
  },[]);
}
function useCase(id:string|null, salesView:boolean, byOrder=false){
  const [state,setState]=useState<{id:string;record?:SalesCase;error?:string}>();
  useEffect(()=>{
    if(!id)return;
    let c=new AbortController();
    const query=new URLSearchParams();
    if(salesView)query.set("scope","sales");
    if(byOrder)query.set("by","order");
    const load=()=>{
      c.abort();c=new AbortController();
      const {signal}=c;
      void read(`/api/sales/pipeline/case/${id}?${query}`,signal)
        .then(record=>{if(!signal.aborted)setState({id,record});})
        // A network or server failure keeps the case on screen, with any unsaved input; lost access still replaces it.
        .catch(e=>{if(!signal.aborted)setState(s=>s?.id===id&&s.record&&!(e.status<500)?s:{id,error:e.message});});
    };
    load();
    window.addEventListener("lead:refresh",load);
    window.addEventListener("pipeline:refresh",load);
    return ()=>{c.abort();window.removeEventListener("lead:refresh",load);window.removeEventListener("pipeline:refresh",load);};
  },[id,salesView,byOrder]);
  return state?.id===id?state:undefined;
}

export function SalesPipeline({salesView=false}:{salesView?:boolean}){
  useAutoRefresh();
  const router=useRouter();
  const params=useSearchParams();
  const initial=useRef(params);
  const [view,setView]=useState<"board"|"table">(initial.current.get("view")==="list"?"table":"board");
  const [model,setModel]=useState(()=>{
    const value=initial.current.get("model")??"";
    if(value==="b2b")return "BusinessBuyer";
    if(value==="b2c")return "Individual";
    if(value==="unclassified")return "Unclassified";
    return models.some(([key])=>key===value)?value:"";
  });
  const [page,setPage]=useState(Math.max(1,Math.min(10000,Number(initial.current.get("page"))||1)));
  const [filters,setFilters]=useState<Filters>(Object.fromEntries(filterKeys.map(key=>[key,initial.current.get(key)??""])));
  const period=filters.period==="all"?"all":filters.period==="custom"||(!filters.period&&(filters.from||filters.to))?"custom":"today";
  const selectedStatuses=filters.order_status?.split(",").filter(Boolean)??[];
  const [data,setData]=useState<Results>();
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);
  const [people,setPeople]=useState<{sales:Sales[];customers:{user_id:string;full_name:string;email?:string}[]}>();
  const [assignFor,setAssignFor]=useState<Lead[]|null>(null),[lostFor,setLostFor]=useState<Lead|null>(null),[adding,setAdding]=useState(false),[moving,setMoving]=useState<{lead:Lead;to:string;caseId:string}|null>(null);
  const [dragging,setDragging]=useState<SalesCase|null>(null),[overStage,setOverStage]=useState(""),[notice,setNotice]=useState("");
  const [selected,setSelected]=useState<Set<string>>(new Set());
  const [expanded,setExpanded]=useState<Set<string>>(new Set());
  const lead=useLeadCommand(salesView);
  /** Dropping a card on a column and pressing its Move button do the same thing: open the matching popup or move it. */
  const moveCard=async(record:SalesCase,to:string)=>{
    const verdict=dropOn(record,to,!!data?.can_assign),l=asLead(record);
    setNotice(verdict.ok?"":verdict.reason);
    if(!verdict.ok||!l)return;
    if(verdict.via==="assign")setAssignFor([l]);
    else if(verdict.via==="lost")setLostFor(l);
    else setMoving({lead:l,to,caseId:record.case_id});
  };
  const filterMenu=useRef<HTMLDetailsElement>(null),boardRef=useRef<HTMLDivElement>(null);
  // The board fills the screen below the toolbar and the legend, so each column scrolls by itself.
  useEffect(()=>{
    const fit=()=>{const b=boardRef.current;if(!b)return;let below=0;for(let e=b.nextElementSibling as HTMLElement|null;e;e=e.nextElementSibling as HTMLElement|null)below+=e.offsetHeight+16;b.style.height=`${Math.max(416,window.innerHeight-b.getBoundingClientRect().top-below-12)}px`;
      // Trim what is still left over so the page itself never scrolls; only the columns do.
      const extra=document.documentElement.scrollHeight-window.innerHeight;if(extra>0)b.style.height=`${Math.max(416,b.offsetHeight-extra)}px`;};
    fit();window.addEventListener("resize",fit);const t=window.setTimeout(fit,400);return()=>{window.removeEventListener("resize",fit);window.clearTimeout(t);};
  });
  const pageSize=view==="board"?100:20;
  const board=new URLSearchParams();
  board.set("view",view==="table"?"list":"board");
  if(model)board.set("model",model);
  if(page>1)board.set("page",String(page));
  for(const key of filterKeys)if(filters[key]?.trim())board.set(key,filters[key]!.trim());
  const boardQuery=board.toString();
  const apiQuery=new URLSearchParams(board);
  apiQuery.delete("view");
  apiQuery.set("period",period);
  if(period!=="custom"){apiQuery.delete("from");apiQuery.delete("to");}
  apiQuery.set("cases","1");
  apiQuery.set("page_size",String(pageSize));
  if(salesView)apiQuery.set("scope","sales");
  const query=apiQuery.toString();
  const caseHref=(id:string,byOrder=false)=>`${base(salesView)}/case/${id}?${boardQuery}${byOrder?"&by=order":""}`;
  // Old links (?case=, ?order=, ?lead=) used to open a side panel; they now open the case page itself.
  useEffect(()=>{
    const first=initial.current,order=first.get("order"),caseId=first.get("case"),legacyLead=first.get("lead");
    if(order)return router.replace(caseHref(order,true));
    if(caseId)return router.replace(caseHref(caseId));
    if(!legacyLead)return;
    const c=new AbortController();
    void read(`/api/sales/pipeline/${legacyLead}${salesView?"?scope=sales":""}`,c.signal)
      .then(detail=>{if(!c.signal.aborted)router.replace(caseHref(detail.design_requests[0]?.request_id??legacyLead));})
      .catch(e=>{if(!c.signal.aborted)setError(e.message);});
    return ()=>c.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[salesView]);
  useEffect(()=>{
    let c=new AbortController();
    const load=()=>{
      c.abort();c=new AbortController();
      const {signal}=c;
      void read(`/api/sales/pipeline?${query}`,signal)
        .then(result=>{if(!signal.aborted){setData(result);setError("");}})
        .catch(e=>{if(!signal.aborted)setError(e.message);})
        .finally(()=>{if(!signal.aborted)setLoading(false);});
    };
    const timer=window.setTimeout(()=>{setLoading(true);load();},250);
    window.addEventListener("lead:refresh",load);
    return ()=>{clearTimeout(timer);c.abort();window.removeEventListener("lead:refresh",load);};
  },[query]);
  useEffect(()=>{history.replaceState(null,"",`${base(salesView)}?${boardQuery}`);},[boardQuery,salesView]);
  useEffect(()=>{
    if(!data?.can_assign||people)return;
    const c=new AbortController();
    void read("/api/sales/pipeline?page_size=1",c.signal).then(r=>{if(!c.signal.aborted)setPeople({sales:r.sales??[],customers:r.customers??[]});}).catch(()=>{});
    return ()=>c.abort();
  },[data?.can_assign,people]);
  useEffect(()=>{
    const close=(e:PointerEvent)=>{const menu=filterMenu.current;if(menu?.open&&!menu.contains(e.target as Node))menu.open=false;};
    document.addEventListener("pointerdown",close);
    return ()=>document.removeEventListener("pointerdown",close);
  },[]);
  const change=(key:keyof Filters,value:string)=>{
    setPage(1);setFilters(f=>({...f,[key]:value}));
    if(key==="q"&&/^(so|dr|crm)-/i.test(value.trim()))setView("table");
  };
  const open=(record:SalesCase)=>router.push(caseHref(record.case_id));
  const button=(record:SalesCase)=><button type="button" className="pipeline-link" onClick={()=>open(record)}>{record.reference}</button>;
  const changeDate=(key:"from"|"to",value:string)=>{
    setPage(1);
    setFilters(current=>{
      const next={...current,[key]:value};
      return {...next,period:next.from||next.to?"custom":"all"};
    });
  };
  const setPeriod=(next:"today"|"all")=>{setPage(1);setFilters(current=>({...current,period:next,from:undefined,to:undefined}));};
  const activeFilters=(["owner","order_status","stage","awaiting","due_missing","from","to"] as const).filter(key=>filters[key]).length;
  const model_=data?.model_counts??{};
  // Assigned is shown inside Lead In: a card there with a red edge has no Sales yet.
  const visibleStages=stages.filter(([key])=>key!=="ASSIGNED");

  return <main className="sales-pipeline">
    <header className="sales-pipeline-header">
      <div><h1>Sales Pipeline</h1><p>{data?.can_assign?"Every new lead lands in Lead In. Press Assign to hand it to a Sales.":"Your assigned leads and orders."}</p></div>
      {data?.can_assign&&<button type="button" className="pb-add" onClick={()=>setAdding(true)}>+ Add lead</button>}
    </header>
    <div className="pb-bar">
      <nav className="pb-tabs" aria-label="Customer model">
        {models.map(([key,label])=>{const [short,long]=label.split(" – ");
          return <button key={key} type="button" aria-pressed={model===key} onClick={()=>{setModel(key);setPage(1);}}>
            <b>{long?short:label}</b>{long&&<small>{long}</small>}{key&&data&&<span>{model_[key]??0}</span>}
          </button>;})}
      </nav>
      <ViewSwitch value={view} options={["board","table"]} onChange={value=>{setView(value==="board"?"board":"table");setPage(1);}}/>
      <div className="pb-tools">
        <label className="pb-search"><span className="visually-hidden">Search</span>
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="m13 13 4 4"/></svg>
          <input type="search" maxLength={100} placeholder="Search name or reference" value={filters.q} onChange={e=>change("q",e.target.value)}/></label>
        <div className="pb-period" role="group" aria-label="Time range">
          <button type="button" aria-pressed={period==="today"} onClick={()=>setPeriod("today")}>Today</button>
          <button type="button" aria-pressed={period==="all"} onClick={()=>setPeriod("all")}>All time</button>
        </div>
        <details className="pb-filter" ref={filterMenu}>
          <summary><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M6 10h8M8.5 15h3"/></svg>Filter{activeFilters>0&&<b>{activeFilters}</b>}</summary>
          <form className="pb-pop" onSubmit={e=>e.preventDefault()}>
            <label>Status<select value={selectedStatuses.length===1?selectedStatuses[0]:""} onChange={e=>change("order_status",e.target.value)}>
              <option value="">All statuses</option>{orderStatusGroups.map(([stage,statuses])=><optgroup key={stage} label={stageLabel[stage]}>{statuses.map(status=><option key={status} value={status}>{ORDER_OPTIONS[status]}</option>)}</optgroup>)}
            </select></label>
                        {data?.can_assign&&people&&<label>Owner<select value={filters.owner} onChange={e=>change("owner",e.target.value)}>
              <option value="">All owners</option>{people.sales.map(p=><option key={p.user_id} value={p.user_id}>{p.full_name}</option>)}
            </select></label>}
            <div className="pb-pop-toggles">{([["awaiting","Awaiting assessment"],["due_missing","Due date missing"]] as const).map(([key,label])=>
              <button key={key} type="button" aria-pressed={filters[key]==="1"} onClick={()=>change(key,filters[key]==="1"?"":"1")}>{label}</button>)}</div>
            <DateRangeChip label="Order date" from={filters.from??""} to={filters.to??""} onFrom={value=>changeDate("from",value)} onTo={value=>changeDate("to",value)}/>
            <button className="pb-pop-clear" type="button" disabled={!activeFilters} onClick={()=>{setFilters(f=>({q:f.q,period:f.period==="all"?"all":undefined}));setPage(1);}}>Clear filters</button>
          </form>
        </details>
      </div>
    </div>
    {error&&<p role="alert" className="pipeline-error">{error}</p>}
    {notice&&<NoticeDialog text={notice} onClose={()=>setNotice("")}/>}
    {!data&&loading&&<p role="status">Loading pipeline…</p>}
    {data&&(view==="board"?<>
      <div className="pb-board" ref={boardRef}>
        {visibleStages.map(([key,label])=>{
          const cards=data.cases.filter(record=>record.stage===key||(key==="LEAD_IN"&&record.stage==="ASSIGNED")).sort((a,b)=>Number(noSalesYet(b))-Number(noSalesYet(a))),open_=expanded.has(key),shown=open_?cards:cards.slice(0,boardLimit);
          return <section className={`pb-col stage-${key.toLowerCase()}${overStage===key&&dragging?(dropOn(dragging,key,!!data.can_assign).ok?" is-over":" is-denied"):""}`} key={key} aria-label={label}
            onDragOver={e=>{if(dragging){e.preventDefault();if(overStage!==key)setOverStage(key);}}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOverStage("");}}
            onDrop={e=>{e.preventDefault();const card=dragging;setDragging(null);setOverStage("");if(card)void moveCard(card,key);}}>
            <h2><i aria-hidden="true"/><b>{label}</b>{key==="CLOSED_WON"&&<small className="pb-chip">Auto</small>}<span>{(data.stage_counts[key]??0)+(key==="LEAD_IN"?data.stage_counts.ASSIGNED??0:0)}</span></h2>
            <div className="pb-col-body">
              {shown.map(record=><LeadCard key={record.case_id} record={record} admin={!!data.can_assign} onOpen={open} onAssign={l=>setAssignFor([l])}
                dragging={dragging?.case_id===record.case_id} onDragStart={()=>{setNotice("");setDragging(record);}} onDragEnd={()=>{setDragging(null);setOverStage("");}}/>)}
              {!cards.length&&<p className="pb-empty">No cases in this stage</p>}
              {cards.length>boardLimit&&<button type="button" className="pb-more" onClick={()=>setExpanded(cur=>{const next=new Set(cur);if(next.has(key))next.delete(key);else next.add(key);return next;})}>{open_?"Show less":`+${cards.length-boardLimit} more`}</button>}
            </div>
          </section>;})}
      </div>
      <footer className="pb-legend"><span>Design readiness badge, one per card by priority:</span>
        {legend.map(([tone,text])=><b key={tone} className={`pb-badge design-${tone}`}>{text}</b>)}
        <span className="pb-legend-sep">Red edge in Lead In: not assigned to a Sales yet</span>
        <span><b className="pb-chip">Auto</b> Closed Won is set by the system when the deposit is confirmed</span></footer>
    </>:<>
      {data.can_assign&&selected.size>0&&<div className="pipeline-bulk" role="status"><b>{selected.size} leads selected</b><button type="button" onClick={()=>setAssignFor(data.cases.filter(r=>selected.has(r.case_id)).flatMap(r=>asLead(r)??[]))}>Assign to Sales</button><button type="button" className="is-secondary" onClick={()=>setSelected(new Set())}>Clear</button></div>}
      <div className="pipeline-table-wrap"><table className="pipeline-table">
      <thead><tr>{data.can_assign&&<th scope="col"><span className="visually-hidden">Select</span></th>}{["Reference","Customer","Product","Stage","Status","Assignee","Requested deadline","Last activity"].map(label=><th key={label} scope="col">{label}</th>)}<th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
      <tbody>{data.cases.map(record=>{
        const l=asLead(record),pickable=!!data.can_assign&&!!l&&record.stage==="LEAD_IN"&&!!record.customer_model;
        const merge=record.merge_status&&record.merge_status!=="Not Registered";
        const canAssign=!!data.can_assign&&!!l&&!closedStage(record.stage),canLose=!!l&&!closedStage(record.stage)&&(!!data.can_assign||record.stage!=="LEAD_IN");
        return <tr key={record.case_id} className="is-clickable" onClick={e=>{if(!(e.target as HTMLElement).closest("button,a,input,label,summary,details"))open(record);}}>
          {data.can_assign&&<td>{pickable&&<input type="checkbox" aria-label={`Select ${record.customer_name}`} checked={selected.has(record.case_id)} onChange={e=>setSelected(cur=>{const next=new Set(cur);if(e.target.checked)next.add(record.case_id);else next.delete(record.case_id);return next;})}/>}</td>}
          <td>{button(record)}</td><td>{record.customer_name}{(record.phone||record.email)&&<small>{[record.phone,record.email].filter(Boolean).join(" · ")}</small>}</td><td>{record.product??"—"}</td>
          <td>{stageLabel[record.stage==="ASSIGNED"?"LEAD_IN":record.stage]??record.stage}</td><td><CaseStatus record={record}/>{merge&&<> <MergeStatus record={record}/></>}</td><td>{record.owner_name??"—"}</td>
          <td>{dayText(record.requested_deadline)}</td><td>{age(record.last_activity_at)?`${age(record.last_activity_at)} ago`:"—"}</td>
          <td className="data-table-menu">{(canAssign||canLose)&&<RowMenu>
            {canAssign&&<button type="button" onClick={()=>setAssignFor([l])}>{l.owner_staff_id?"Reassign":"Assign to Sales"}</button>}
            {canLose&&<button type="button" onClick={()=>setLostFor(l)}>Mark as lost</button>}
          </RowMenu>}</td>
        </tr>;})}{!data.cases.length&&<tr><td colSpan={10}>No cases match these filters.</td></tr>}</tbody></table></div></>)}
    {data&&data.total>pageSize&&<TableFooter page={page} pageSize={pageSize} total={data.total} busy={loading} onPage={setPage}/>}
    {lead.error&&<p role="alert" className="pipeline-error">{lead.error}</p>}
    {assignFor&&<AssignDialog leads={assignFor} sales={people?.sales??[]} command={lead.command} onClose={()=>{setAssignFor(null);setSelected(new Set());}}/>}
    {lostFor&&<LostDialog lead={lostFor} command={lead.command} onClose={()=>setLostFor(null)}/>}
    {moving&&<MoveDialog lead={moving.lead} to={moving.to} salesView={salesView} error={lead.error} command={lead.command} onOpenCase={()=>router.push(caseHref(moving.caseId))} onClose={()=>{setMoving(null);lead.setError("");}}/>}
    {adding&&<AddLeadDialog customers={people?.customers??[]} command={lead.command} onClose={()=>setAdding(false)}/>}
  </main>;
}

const boardLimit=4;
const orderStatuses=orderStatusGroups.flatMap(([,statuses])=>statuses);
const legend=[["overdue","Overdue"],["ready","Design ready"],["dony","Dony design"],["customer","Customer design"]] as const;
const Icon=({d}:{d:ReactNode})=><svg className="pb-icon" viewBox="0 0 20 20" aria-hidden="true">{d}</svg>;

/** S27 section 3.6 card: who, what they need, how to reach them, who owns it and one design badge. */
function LeadCard({record,admin,onOpen,onAssign,dragging,onDragStart,onDragEnd}:{record:SalesCase;admin:boolean;onOpen:(r:SalesCase)=>void;onAssign:(l:Lead)=>void;dragging:boolean;onDragStart:()=>void;onDragEnd:()=>void}){
  const grouped=record.kind==="consultation"&&(record.request_count??0)>0,badge=designBadge(record),lead=asLead(record);
  const merge=record.merge_status&&record.merge_status!=="Not Registered",summary=record.requirement_summary??record.product;
  const requests=record.request_count??0,wait=age(record.stage_entered_at);
  /** An order whose customer has no Sales owner yet: the Admin assigns the customer's lead from here. */
  const orderOwnerless=admin&&record.order_id&&record.consultation_id&&record.version&&!record.owner_staff_id&&!closedStage(record.stage)
    ?{consultation_id:record.consultation_id,customer_id:"",full_name:record.customer_name,customer_model:record.customer_model??null,pipeline_stage:"LEAD_IN",owner_staff_id:null,version:record.version}:null;
  return <article className={`pb-card${badge?.tone==="overdue"||noSalesYet(record)||record.stage==="LEAD_IN"?" is-overdue":""}${dragging?" is-dragging":""}`} draggable={!closedStage(record.stage)} onDragStart={e=>{e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",record.case_id);onDragStart();}} onDragEnd={onDragEnd} onClick={e=>{if(!(e.target as HTMLElement).closest("button,a"))onOpen(record);}}>
    <div className="pb-card-head"><span className="pb-avatar" style={{background:avatarColour(record.customer_name)}} aria-hidden="true">{initials(record.customer_name)}</span>
      <div><h3><button type="button" aria-label={`${record.reference} ${record.customer_name}`} onClick={()=>onOpen(record)}>{record.customer_name}</button></h3>
        <small>{record.reference}</small></div>
      {requests>1&&<span className="pb-count" title={`${requests} design requests`}>{requests} requests</span>}</div>
    {summary&&<p className="pb-summary"><Icon d={<path d="M5 3.5h7l3 3v10H5zM8 10h4M8 13h4"/>}/><span>{summary}</span></p>}
    {record.phone&&<p className="pb-meta"><Icon d={<path d="M5 3h3l1.5 3.5-2 1.2a9 9 0 0 0 4.8 4.8l1.2-2L17 12v3a2 2 0 0 1-2 2A12 12 0 0 1 3 5a2 2 0 0 1 2-2"/>}/><span>{record.phone}</span></p>}
    {record.email&&<p className="pb-meta"><Icon d={<path d="M3 5.5h14v9H3zM3.5 6l6.5 5 6.5-5"/>}/><span>{record.email}</span></p>}
    {grouped&&requests>1&&record.request_states&&<p className="pb-states">{Object.entries(record.request_states).map(([state,n])=><span key={state}>{n} {stateLabel[state]??state}</span>)}</p>}
    {merge&&<p className="pb-status">Merge status: <MergeStatus record={record}/></p>}
    <footer className="pb-card-foot">
      <div className="pb-foot-row"><span className="pb-owner">{record.owner_name?<><span className="pb-avatar is-small" style={{background:avatarColour(record.owner_name)}} aria-hidden="true">{initials(record.owner_name)}</span>{record.owner_name}</>:record.stage==="LEAD_IN"?(admin&&lead&&wait?<small className="pb-wait">Waiting {wait}</small>:null):<em>Unassigned</em>}</span>
      <span className="pb-foot-right">{!grouped&&(record.order_status||record.request_status)&&<CaseStatus record={record}/>}
      {badge&&<span className={`pb-badge design-${badge.tone}`}>{badge.label}</span>}
      {((admin&&lead&&record.stage==="LEAD_IN")||orderOwnerless)&&<button type="button" className="pb-assign" onClick={()=>onAssign((lead??orderOwnerless)!)}>Assign</button>}</span></div>
    </footer>
  </article>;
}

/** A lead normally appears by itself when a customer sends a design request; this adds one for a customer that has none open. */
function AddLeadDialog({customers,command,onClose}:{customers:{user_id:string;full_name:string;email?:string}[];command:(b:Record<string,unknown>)=>Promise<boolean>;onClose:()=>void}){
  const [customer,setCustomer]=useState(""),[model,setModel]=useState(""),[busy,setBusy]=useState(false),ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal();},[]);
  return <dialog ref={ref} className="pipeline-dialog" onClose={onClose} aria-labelledby="add-lead-title"><h2 id="add-lead-title">Add lead</h2>
    <p>A lead is created automatically when a customer sends a design request or places an order. Add one here when a customer who has an account contacts you by phone or Zalo and has no open lead yet.</p>
    {customers.length?<label>Customer *<select value={customer} onChange={e=>setCustomer(e.target.value)}><option value="">Choose customer</option>{customers.map(c=><option key={c.user_id} value={c.user_id}>{c.full_name}{c.email?` · ${c.email}`:""}</option>)}</select></label>
      :<p>Every customer already has an open lead.</p>}
    {customers.length>0&&<label>Customer type *<select value={model} onChange={e=>setModel(e.target.value)}><option value="">Choose customer type</option><option value="BusinessBuyer">Business Buyer (B2B)</option><option value="Individual">Individual Buyer (B2C)</option></select></label>}
    <div className="pipeline-dialog-actions"><button type="button" className="is-secondary" onClick={()=>ref.current?.close()}>Cancel</button>
      <button type="button" disabled={busy||!customer||!model} onClick={()=>{setBusy(true);void command({action:"create",customer_id:customer,customer_model:model}).then(ok=>{setBusy(false);if(ok)ref.current?.close();});}}>Add lead</button></div>
  </dialog>;
}

/** Moving into Design & Spec needs the design route: Dony designs it (design service) or the customer brings or makes their own design. */
/** Says why a card cannot go where it was dropped. */
function NoticeDialog({text,onClose}:{text:string;onClose:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal();},[]);
  return <dialog ref={ref} className="pipeline-dialog pipeline-leave" onClose={onClose} aria-labelledby="notice-title"><h2 id="notice-title">This card cannot go there</h2><p>{text}</p>
    <div className="pipeline-dialog-actions"><button type="button" onClick={()=>ref.current?.close()}>OK</button></div></dialog>;
}

function MoveDialog({lead,to,salesView,error,command,onOpenCase,onClose}:{lead:Lead;to:string;salesView:boolean;error:string;command:(b:Record<string,unknown>)=>Promise<boolean>;onOpenCase:()=>void;onClose:()=>void}){
  /** Everything the move needs is asked here: the customer contact, the lead profile and the design route. The server still checks each gate. */
  const ref=useRef<HTMLDialogElement>(null),now=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,16);
  const [busy,setBusy]=useState(false),[detail,setDetail]=useState<{lead:Lead;interactions:unknown[]}>(),[loadError,setLoadError]=useState("");
  const [channel,setChannel]=useState("Phone"),[at,setAt]=useState(now),[summary,setSummary]=useState("");
  const from=OPEN_PATH.indexOf(lead.pipeline_stage as never),target=OPEN_PATH.indexOf(to as never);
  useEffect(()=>{ref.current?.showModal();},[]);
  useEffect(()=>{void fetch(`/api/sales/pipeline/${lead.consultation_id}${salesView?"?scope=sales":""}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(b.error?.message??"Could not load the lead.");return b;})
    .then(b=>setDetail(b))
    .catch(e=>setLoadError(e instanceof Error?e.message:"Could not load the lead."));},[lead.consultation_id,salesView]);
  const l=detail?.lead,needContact=from<=1&&target>=2,hadContact=!!detail?.interactions?.length;
  // Design & Spec Alignment is where the lead profile and the design route are completed; Proposal needs them plus design readiness.
  const missing=to==="PROPOSAL_QUOTATION"&&l?[!(l.product_interest&&l.estimated_quantity&&l.requested_deadline)&&"the lead profile (product interest, estimated quantity, requested deadline)",!l.design_source&&"the design route",l.design_readiness!=="ReadyForQuotation"&&"design readiness (Ready for quotation: an approved in-scope design and a complete checklist)"].filter(Boolean) as string[]:[];
  const notReady=missing.length>0,contactOk=!needContact||hadContact||!!summary.trim(),ok=!!l&&!notReady&&contactOk;
  const fresh=async()=>{const r=await fetch(`/api/sales/pipeline/${lead.consultation_id}${salesView?"?scope=sales":""}`,{cache:"no-store"});const b=await r.json();return r.ok?Number(b.lead.version):null;};
  async function submit(){
    setBusy(true);
    try{
      if(needContact&&summary.trim()&&!await command({action:"interaction",consultation_id:lead.consultation_id,interaction_type:"General",channel,summary:summary.trim(),occurred_at:`${at}:00+07:00`}))return;
      for(const stage of OPEN_PATH.slice(from+1,target+1)){
        const v=await fresh();if(v===null||!await command({action:"stage",consultation_id:lead.consultation_id,expected_version:v,target_stage:stage,fields:{}}))return;
      }
      ref.current?.close();
    }finally{setBusy(false);}
  }
  return <dialog ref={ref} className="pipeline-dialog move-dialog" onClose={onClose} aria-labelledby="move-title"><h2 id="move-title">Move {lead.full_name} to {stageLabel[to]}</h2>
    {loadError&&<p role="alert" className="pipeline-error">{loadError}</p>}
    {!l&&!loadError&&<p role="status">Loading lead…</p>}
    {l&&<>
      {needContact&&<fieldset><legend>Customer contact{hadContact?"":" *"}</legend>
        {hadContact&&<small>A contact is already logged. Add another only if you want to.</small>}
        <label>Channel<select value={channel} onChange={e=>setChannel(e.target.value)}>{["Phone","Email","Zalo","Messenger","Meeting","Other"].map(c=><option key={c} value={c}>{c}</option>)}</select></label>
        <label>When (Vietnam time)<input type="datetime-local" max={now()} value={at} onChange={e=>setAt(e.target.value)}/></label>
        <label>What was discussed<textarea rows={2} maxLength={5000} value={summary} onChange={e=>setSummary(e.target.value)}/></label></fieldset>}
      {notReady&&<p className="pipeline-hint">This lead cannot go to Proposal yet. Still missing: {missing.join("; ")}. Complete them in Design & Spec Alignment on the case page.</p>}
    </>}
    {error&&<p role="alert" className="pipeline-error">{error}</p>}
    {needContact&&/interaction/i.test(error)&&<p className="pipeline-hint">Only a contact logged by the assigned Sales{l?.owner_name?` (${l.owner_name})`:""} counts for this move. Ask them to log it, or reassign the lead.</p>}
    <div className="pipeline-dialog-actions"><button type="button" className="is-secondary" onClick={()=>ref.current?.close()}>Cancel</button>
      {notReady?<button type="button" onClick={onOpenCase}>Open case</button>:<button type="button" disabled={busy||!ok} onClick={()=>void submit()}>Move</button>}</div>
  </dialog>;
}

function CaseStatus({record}:{record:SalesCase}){
  return record.order_status?<span className="pipeline-badge">{ORDER_OPTIONS[record.order_status]}</span>
    :record.request_status?<StatusBadge status={record.request_status}/>:<span>Consultation</span>;
}
function MergeStatus({record}:{record:SalesCase}){
  return <StatusBadge status={record.merge_status??"Not Registered"}/>;
}

export function SalesCasePage({id,salesView}:{id:string;salesView:boolean}){
  useAutoRefresh();
  const params=useSearchParams();
  const state=useCase(id,salesView,params.get("by")==="order");
  const record=state?.record;
  const back=boardParams(new URLSearchParams(params));
  return <main className="sales-pipeline pipeline-case-page">
    <Link className="pipeline-link" href={`${base(salesView)}?${back}`}>Back to Sales Pipeline</Link>
    {state?.error?<><h1>Sales case</h1><p role="alert">{state.error}</p></>:record?<>
      {(()=>{
        const head=(badge:ReactNode)=><header className="case-head"><h1>{record.reference}</h1>
          <p>{!record.consultation_id&&<><span>{record.customer_name}</span>{record.product&&<span>{record.product}</span>}</>}<span className={`pipeline-badge stage-chip stage-${(record.stage==="ASSIGNED"?"LEAD_IN":record.stage).toLowerCase()}`}>{stageLabel[record.stage==="ASSIGNED"?"LEAD_IN":record.stage]??record.stage}</span>{!record.order_id&&<CaseStatus record={record}/>}{record.order_id&&<MergeStatus record={record}/>}{badge}</p>
        </header>;
        const body=(header:ReactNode,top:ReactNode,orderTab:ReactNode)=>record.consultation_id
          ?<SalesCaseCrm key={record.case_id} id={record.consultation_id} requestId={record.request_id} admin={record.can_assign===true} salesView={salesView} converted={!!record.order_id} header={header} top={top} orderTab={orderTab}/>
          :<>{header}{top}{orderTab}{record.request_id&&!salesView&&record.can_assign&&<Link href="/admin/design-requests">Review design request</Link>}</>;
        return record.order_id?<PipelineOrderDetail id={record.order_id} salesView={salesView} render={(top,orderTab,badge)=>body(head(badge),top,orderTab)}/>:body(head(null),null,null);
      })()}
    </>:<p role="status">Loading case…</p>}
  </main>;
}
