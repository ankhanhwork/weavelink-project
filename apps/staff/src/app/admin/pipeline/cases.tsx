"use client";

import Link from "next/link";
import {useRouter,useSearchParams} from "next/navigation";
import {useEffect,useRef,useState,type ReactNode} from "react";
import type {OrderState} from "../../../../../../packages/domain/orders/model";
import {DateRangeChip,RowMenu,TableFooter} from "../../table-kit";
import {StatusBadge} from "../../staff-status-badge";
import {PipelineOrderDetail} from "../orders/[id]/detail";
import {AssignDialog,LostDialog,SalesCaseCrm,signInAfterExpiry,useLeadCommand,type Lead,type Sales} from "./pipeline";
import {age,avatarColour,designBadge,initials,nextStep,noSalesYet,BOARD,place} from "../../../lib/pipeline-card";
import {OPEN_PATH,canDrag,dropOn} from "../../../lib/pipeline-move";
import {ORDER_OPTIONS} from "./related-orders";
import {stateLabel} from "./lead-requests";
import {QuoteCard,quoteColumn,useQuoteRequests,type QuoteRequest} from "./quote-cards";
import {CaseTabs,CopyLink,initialTab,Properties,StageBar,type OrderSlots} from "./case-parts";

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
  stage_entered_at?:string;updated_at?:string;design_source?:string|null;contact_name?:string;contact_title?:string;organization_name?:string|null;account_pending?:boolean;design_readiness?:string|null;design_due_at?:string|null;last_activity_at?:string;request_count?:number;request_states?:Record<string,number>;
};
type Results={cases:SalesCase[];total:number;stage_counts:Record<string,number>;model_counts:Record<string,number>;can_assign?:boolean};
/** The board computes its columns from the cards, so it reads every page (up to 500 cards). The list stays paged. */
async function readAll(query:string,signal:AbortSignal){
  const first=await read(`/api/sales/pipeline?${query}`,signal);
  const params=new URLSearchParams(query);
  if(params.get("page_size")!=="100"||params.get("page"))return first;
  for(let page=2;page<=5&&first.cases.length<first.total;page++){
    params.set("page",String(page));
    first.cases.push(...(await read(`/api/sales/pipeline?${params}`,signal)).cases);
  }
  return first;
}
const CARD_FIELDS=[["contact","Contact person"],["summary","Need"],["phone","Phone"],["email","Email"],["owner","Owner"],["badge","Status badge"]] as const;
type CardField=typeof CARD_FIELDS[number][0];
const SORTS=[["activity","Latest activity"],["waiting","Waiting longest"],["name","Customer A–Z"]] as const;
type Sort=typeof SORTS[number][0];
const closedStage=(stage:string)=>stage==="CLOSED_WON"||stage==="CLOSED_LOST";
const noOwner=(r:SalesCase)=>!closedStage(r.stage)&&!r.owner_staff_id&&!r.owner_name;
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
    signInAfterExpiry();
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
  const period=filters.period==="today"?"today":filters.period!=="all"&&(filters.from||filters.to)?"custom":"all";
  const selectedStatuses=filters.order_status?.split(",").filter(Boolean)??[];
  const [data,setData]=useState<Results>();
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);
  const [people,setPeople]=useState<{sales:Sales[];customers:{user_id:string;full_name:string;email?:string}[]}>();
  const [resend,setResend]=useState<SalesCase|null>(null);
  const [assignFor,setAssignFor]=useState<Lead[]|null>(null),[lostFor,setLostFor]=useState<Lead|null>(null),[adding,setAdding]=useState(false),[moving,setMoving]=useState<{lead:Lead;to:string;caseId:string}|null>(null);
  const [dragging,setDragging]=useState<SalesCase|null>(null),[overStage,setOverStage]=useState(""),[notice,setNotice]=useState<ReactNode>("");
  const [selected,setSelected]=useState<Set<string>>(new Set());
  const [expanded,setExpanded]=useState<Set<string>>(new Set());
  // Board view only, as in the mockup: Completed and Lost start as strips; every column starts as one list.
  const [folded,setFolded]=useState<Set<string>>(new Set(["completed","lost"])),[split,setSplit]=useState<Set<string>>(new Set());
  const [quick,setQuick]=useState<""|"unassigned"|"dony">("");
  // Sort and Manage fields shape the board only; the chosen fields are remembered on this computer.
  const [sort,setSort]=useState<Sort>("activity"),[hidden,setHidden]=useState<Set<string>>(new Set());
  useEffect(()=>{try{setHidden(new Set(JSON.parse(localStorage.getItem("pipeline-hidden-fields")??"[]")));}catch{}},[]);
  const toggleField=(key:CardField)=>setHidden(cur=>{const next=new Set(cur);if(!next.delete(key))next.add(key);localStorage.setItem("pipeline-hidden-fields",JSON.stringify([...next]));return next;});
  const found=(r:SalesCase)=>{const q=(filters.q??"").trim().toLowerCase();return !q||[r.customer_name,r.contact_name,r.phone,r.email,r.reference].some(v=>v?.toLowerCase().includes(q));};
  const bySort=(a:SalesCase,b:SalesCase)=>sort==="name"?a.customer_name.localeCompare(b.customer_name,"vi")
    :sort==="waiting"?String(a.stage_entered_at??a.updated_at??"").localeCompare(String(b.stage_entered_at??b.updated_at??""))
    :Number(noSalesYet(b))-Number(noSalesYet(a));
  const flip=(set:typeof setFolded,key:string)=>set(cur=>{const next=new Set(cur);if(!next.delete(key))next.add(key);return next;});
  const {quotes}=useQuoteRequests();
  const lead=useLeadCommand(salesView);
  /** Dropping a card on a column and pressing its Move button do the same thing: open the matching popup or move it. */
  const moveCard=async(record:SalesCase,to:string,sub?:string)=>{
    const column=BOARD.find(c=>c.key===to)!,from=place(record);
    const stage=column.drop,verdict=dropOn(record,stage,!!data?.can_assign),l=asLead(record);
    // Orders and running design requests place the card themselves; moving it by hand would change nothing on the board.
    const system=!!record.order_id||record.kind!=="consultation"||REQUEST_DRIVEN.includes(record.request_status??"");
    const refuse=(reason:string)=>setNotice(<Blocked record={record} to={to} sub={sub} reason={reason} href={caseHref(record.case_id,!!record.order_id&&!record.consultation_id)}/>);
    if(from.col===to&&sub==="Contacted"&&record.stage==="ASSIGNED"&&!system&&l){setNotice("");setMoving({lead:l,to:"CONTACTED",caseId:record.case_id});return;}
    if(from.col===to){if(sub&&sub!==from.sub)refuse("Sub-columns are filled by what has happened on the case, so a card cannot be dragged between them.");return;}
    if(system)return refuse("This card moves by itself when the order or design request changes.");
    if(!verdict.ok||!l)return refuse((!verdict.ok&&verdict.reason)||"That move is not allowed.");
    setNotice("");
    if(verdict.via==="assign")setAssignFor([l]);
    else if(verdict.via==="lost")setLostFor(l);
    else setMoving({lead:l,to:stage,caseId:record.case_id});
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
  if(view==="board")apiQuery.delete("q");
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
      void readAll(query,signal)
        .then(result=>{if(!signal.aborted){setData(result);setError("");}})
        .catch(e=>{if(!signal.aborted)setError(e.message);})
        .finally(()=>{if(!signal.aborted)setLoading(false);});
    };
    const timer=window.setTimeout(()=>{setLoading(true);load();},250);
    window.addEventListener("lead:refresh",load);
    return ()=>{clearTimeout(timer);c.abort();window.removeEventListener("lead:refresh",load);};
  },[query]);
  useEffect(()=>{history.replaceState(history.state,"",`${base(salesView)}?${boardQuery}`);},[boardQuery,salesView]);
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

  return <main className="sales-pipeline">
    <header className="sales-pipeline-header">
      <div><h1>Sales Pipeline</h1><p>{data?.can_assign?"Every new lead lands in Lead In. Press Assign to hand it to a Sales.":"Your assigned leads and orders."}</p></div>
      {data?.can_assign&&<button type="button" className="pb-add" onClick={()=>setAdding(true)}>+ Add lead</button>}
    </header>
    <div className="pb-bar">
      <nav className="pb-tabs" aria-label="Customer model">
        {models.filter(([key])=>key!=="Unclassified"||model===key||!!model_[key]).map(([key,label])=>{const [short,long]=label.split(" – ");
          return <button key={key} type="button" aria-pressed={model===key} onClick={()=>{setModel(key);setPage(1);}}>
            <b>{long?short:label}</b>{long&&<small>{long}</small>}{key&&data&&<span>{model_[key]??0}</span>}
          </button>;})}
      </nav>
      <div className="pb-views" role="group" aria-label="Layout">
        {([["board","Board"],["table","List"]] as const).map(([key,label])=><button key={key} type="button" aria-label={key==="board"?"Board view":"Table view"} aria-pressed={view===key} onClick={()=>{setView(key);setPage(1);}}>{label}</button>)}
      </div>
      <div className="pb-tools">
        <label className="pb-search"><span className="visually-hidden">Search</span>
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="m13 13 4 4"/></svg>
          <input type="search" maxLength={100} placeholder="Search name, phone, email" value={filters.q} onChange={e=>change("q",e.target.value)}/></label>
        <details className="pb-filter" ref={filterMenu}>
          <summary><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M6 10h8M8.5 15h3"/></svg>Filter{activeFilters>0&&<b>{activeFilters}</b>}</summary>
          <form className="pb-pop" onSubmit={e=>e.preventDefault()}>
            <div className="pb-period" role="group" aria-label="Time range">
              <button type="button" aria-pressed={period==="today"} onClick={()=>setPeriod("today")}>Today</button>
              <button type="button" aria-pressed={period==="all"} onClick={()=>setPeriod("all")}>All time</button>
            </div>
            <label>Status<select value={selectedStatuses.length===1?selectedStatuses[0]:""} onChange={e=>change("order_status",e.target.value)}>
              <option value="">All statuses</option>{orderStatusGroups.map(([stage,statuses])=><optgroup key={stage} label={stageLabel[stage]}>{statuses.map(status=><option key={status} value={status}>{ORDER_OPTIONS[status]}</option>)}</optgroup>)}
            </select></label>
                        {data?.can_assign&&people&&<label>Owner<select value={filters.owner} onChange={e=>change("owner",e.target.value)}>
              <option value="">All owners</option>{people.sales.map(p=><option key={p.user_id} value={p.user_id}>{p.full_name}</option>)}
            </select></label>}
            <div className="pb-pop-toggles">{([["awaiting","Awaiting assessment"],["due_missing","Due date missing"]] as const).map(([key,label])=>
              <button key={key} type="button" aria-pressed={filters[key]==="1"} onClick={()=>change(key,filters[key]==="1"?"":"1")}>{label}</button>)}</div>
            <DateRangeChip label="Order date" from={filters.from??""} to={filters.to??""} onFrom={value=>changeDate("from",value)} onTo={value=>changeDate("to",value)}/>
            <button className="pb-pop-clear" type="button" disabled={!activeFilters} onClick={()=>{setFilters(f=>({q:f.q,period:f.period==="today"?"today":undefined}));setPage(1);}}>Clear filters</button>
          </form>
        </details>
        <details className="pb-filter">
          <summary><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4v12M7 16l-3-3M7 4l3 3M13 16V4M13 4l3 3M13 16l-3-3"/></svg>Sort</summary>
          <div className="pb-pop pb-menu">{SORTS.map(([key,label])=><button key={key} type="button" aria-pressed={sort===key} onClick={()=>setSort(key)}>{label}</button>)}</div>
        </details>
        <details className="pb-filter">
          <summary><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4h14v12H3zM8 4v12M13 4v12"/></svg>Manage fields</summary>
          <div className="pb-pop pb-menu">{CARD_FIELDS.map(([key,label])=><label key={key}><input type="checkbox" checked={!hidden.has(key)} onChange={()=>toggleField(key)}/> {label}</label>)}</div>
        </details>
      </div>
    </div>
    {error&&<p role="alert" className="pipeline-error">{error}</p>}
    {notice&&<NoticeDialog text={notice} onClose={()=>setNotice("")}/>}
    {!data&&loading&&<p role="status">Loading pipeline…</p>}
    {data&&(view==="board"?<>
      <div className="pb-alerts" role="group" aria-label="Quick filters">
        {([["unassigned","Without a Sales","Assign a Sales to these",noOwner],["dony","Dony's turn","Waiting for Dony to act",(r:SalesCase)=>nextStep(r)?.who==="dony"]] as const).map(([key,label,hint,match])=>{
          const n=data.cases.filter(match).length;
          return <button key={key} type="button" title={hint} className={`is-${key}`} aria-pressed={quick===key} disabled={!n&&quick!==key} onClick={()=>setQuick(quick===key?"":key)}><b>{n}</b><span>{label}</span></button>;})}
        {data.total>data.cases.length&&<small>Counts cover the {data.cases.length} newest of {data.total} cards.</small>}
      </div>
      <div className="pb-board" role="region" aria-label="Sales pipeline" tabIndex={0} ref={boardRef}
        onDragOver={e=>{const b=e.currentTarget,r=b.getBoundingClientRect();if(e.clientX>r.right-70)b.scrollLeft+=24;else if(e.clientX<r.left+70)b.scrollLeft-=24;}}
        onPointerDown={e=>{
          // Dragging the empty board pans it sideways, as well as the scrollbar.
          if(e.pointerType!=="mouse"||e.button!==0||(e.target as HTMLElement).closest("article,button,a")||e.nativeEvent.offsetY>=e.currentTarget.clientHeight&&e.target===e.currentTarget)return;
          const b=e.currentTarget,x=e.clientX,left=b.scrollLeft,move=(m:PointerEvent)=>{b.scrollLeft=left-(m.clientX-x);},up=()=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);};
          e.preventDefault();window.addEventListener("pointermove",move);window.addEventListener("pointerup",up);}}>
        {BOARD.map(({key,label,drop,subs})=>{
          // A lead that only holds a large-order quote request is shown by that quote card, not twice.
          const asked=key==="quote"?quotes.filter(x=>(!model||x.customer_model===model)&&(quick===""||(quick==="unassigned"?!x.owner_name:x.status==="Requested"))&&!(x.status==="Expired"&&quotes.some(n=>n.consultation_id===x.consultation_id&&n.product===x.product&&n.created_at>x.created_at))):[];
          const cards=data.cases.filter(record=>place(record).col===key)
            .filter(record=>!(record.kind==="consultation"&&!record.request_count&&quotes.some(x=>x.consultation_id===record.consultation_id)))
            .filter(record=>quick===""||(quick==="unassigned"?noOwner(record):nextStep(record)?.who==="dony"))
            .filter(found).sort(bySort);
          const isFolded=folded.has(key),isSplit=split.has(key)&&subs.length>0,openSubs=subs.filter(s=>!folded.has(`${key}:${s}`)).length;
          const list=(items:SalesCase[],id:string,priced:QuoteRequest[]=[])=>{const open_=expanded.has(id),shown=open_?items:items.slice(0,boardLimit);
            return <div className="pb-col-body">
              {priced.map(x=><QuoteCard key={x.quote_request_id} quote={x} onOpen={()=>router.push(x.consultation_id?`${base(salesView)}/case/${x.consultation_id}?tab=quote`:`${base(salesView)}/quote/${x.quote_request_id}`)}/>)}
              {shown.map(record=><LeadCard key={record.case_id} hidden={hidden} record={record} admin={!!data.can_assign} onOpen={open} onAssign={l=>setAssignFor([l])} onResend={setResend}
                dragging={dragging?.case_id===record.case_id} onDragStart={()=>{setNotice("");setDragging(record);}} onDragEnd={()=>{setDragging(null);setOverStage("");}}/>)}
              {!items.length&&!priced.length&&<p className="pb-empty">No cases</p>}
              {items.length>boardLimit&&<button type="button" className="pb-more" onClick={()=>flip(setExpanded,id)}>{open_?"Show less":`+${items.length-boardLimit} more`}</button>}
            </div>;};
          const strip=(name:string,count:number,id:string)=><button type="button" className="pb-strip" aria-expanded="false" aria-label={`Open column ${name}`} onClick={()=>flip(setFolded,id)}><span>{count}</span><b>{name}</b></button>;
          return <section className={`pb-col col-${key}${isFolded?" is-folded":""}${isSplit?" is-split":""}${overStage===key&&dragging?(dropOn(dragging,drop,!!data.can_assign).ok?" is-over":" is-denied"):""}`} style={isSplit&&!isFolded?{flexGrow:openSubs||1,flexBasis:`${openSubs*13+(subs.length-openSubs)*2.6}rem`}:undefined} key={key} aria-label={label}
            onDragOver={e=>{if(dragging){e.preventDefault();if(overStage!==key)setOverStage(key);}}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOverStage("");}}
            onDrop={e=>{e.preventDefault();const card=dragging;setDragging(null);setOverStage("");if(card)void moveCard(card,key,(e.target as HTMLElement).closest<HTMLElement>("[data-sub]")?.dataset.sub);}}>
            {isFolded?strip(label,cards.length+asked.length,key):<>
              <h2><i aria-hidden="true"/><b>{label}</b><span>{cards.length+asked.length}</span>
                {subs.length>0&&<button type="button" className="pb-tool" aria-pressed={isSplit} aria-label={`${isSplit?"Hide":"Show"} sub-columns of ${label}`} title={isSplit?"− Sub-columns":"+ Sub-columns"} onClick={()=>flip(setSplit,key)}>{isSplit?"⤡":"⤢"}</button>}
                <button type="button" className="pb-tool" aria-label={`Collapse column ${label}`} title="Collapse" onClick={()=>flip(setFolded,key)}>⇤</button></h2>
              {isSplit?<div className="pb-subs">{subs.map(name=>{const id=`${key}:${name}`,items=cards.filter(r=>place(r).sub===name),priced=asked.filter(x=>quoteColumn[x.status]===name);
                return folded.has(id)?<div className="pb-sub is-folded" data-sub={name} key={name}>{strip(name,items.length+priced.length,id)}</div>
                  :<div className="pb-sub" data-sub={name} key={name}><h3><span>{name}</span><b>{items.length+priced.length}</b><button type="button" className="pb-tool" aria-label={`Collapse column ${name}`} title="Collapse" onClick={()=>flip(setFolded,id)}>⇤</button></h3>{list(items,id,priced)}</div>;})}</div>:list(cards,key,asked)}
            </>}
          </section>;})}
      </div>
      <footer className="pb-legend"><span>Design readiness badge, one per card by priority:</span>
        {([["overdue","Overdue"],["revision","Revision needed"],["review","In review"],["ready","Design ready"],["dony","Dony design"],["customer","Customer design"]] as const).map(([tone,text])=><b key={tone} className={`pb-badge design-${tone}`}>{text}</b>)}
        <span className="pb-legend-sep">Dashed red card: no Sales yet</span></footer>
    </>:<>
      {data.can_assign&&selected.size>0&&<div className="pipeline-bulk" role="status"><b>{selected.size} leads selected</b><button type="button" onClick={()=>setAssignFor(data.cases.filter(r=>selected.has(r.case_id)).flatMap(r=>asLead(r)??[]))}>Assign to Sales</button><button type="button" className="is-secondary" onClick={()=>setSelected(new Set())}>Clear</button></div>}
      <div className="pipeline-table-wrap" role="region" aria-label="Sales pipeline" tabIndex={0}><table className="pipeline-table">
      <thead><tr>{data.can_assign&&<th scope="col"><span className="visually-hidden">Select</span></th>}{["Reference","Customer","Product","Stage","Status","Assignee","Requested deadline","Last activity"].map(label=><th key={label} scope="col">{label}</th>)}<th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
      <tbody>{data.cases.map(record=>{
        const l=asLead(record),pickable=!!data.can_assign&&!!l&&record.stage==="LEAD_IN"&&!!record.customer_model;
        const merge=record.merge_status&&record.merge_status!=="Not Registered";
        const canAssign=!!data.can_assign&&!!l&&!closedStage(record.stage),canLose=!!l&&!closedStage(record.stage)&&(!!data.can_assign||record.stage!=="LEAD_IN");
        return <tr key={record.case_id} className="is-clickable" onClick={e=>{if(!(e.target as HTMLElement).closest("button,a,input,label,summary,details"))open(record);}}>
          {data.can_assign&&<td>{pickable&&<input type="checkbox" aria-label={`Select ${record.customer_name}`} checked={selected.has(record.case_id)} onChange={e=>setSelected(cur=>{const next=new Set(cur);if(e.target.checked)next.add(record.case_id);else next.delete(record.case_id);return next;})}/>}</td>}
          <td>{button(record)}</td><td>{record.customer_name}{(record.phone||record.email)&&<small>{[record.phone,record.email].filter(Boolean).join(" · ")}</small>}</td><td>{record.product??"—"}</td>
          <td>{BOARD.find(c=>c.key===place(record).col)!.label}</td><td><CaseStatus record={record}/>{merge&&<> <MergeStatus record={record}/></>}</td><td>{record.owner_name??"—"}</td>
          <td>{dayText(record.requested_deadline)}</td><td>{age(record.last_activity_at)?`${age(record.last_activity_at)} ago`:"—"}</td>
          <td className="data-table-menu">{(canAssign||canLose)&&<RowMenu>
            {canAssign&&<button type="button" onClick={()=>setAssignFor([l])}>{l.owner_staff_id?"Reassign":"Assign to Sales"}</button>}
            {canLose&&<button type="button" onClick={()=>setLostFor(l)}>Mark as lost</button>}
          </RowMenu>}</td>
        </tr>;})}{!data.cases.length&&<tr><td colSpan={10}>No cases match these filters.</td></tr>}</tbody></table></div></>)}
    {data&&view==="table"&&data.total>pageSize&&<TableFooter page={page} pageSize={pageSize} total={data.total} busy={loading} onPage={setPage}/>}
    {lead.error&&<p role="alert" className="pipeline-error">{lead.error}</p>}
    {assignFor&&<AssignDialog leads={assignFor} sales={people?.sales??[]} command={lead.command} onClose={()=>{setAssignFor(null);setSelected(new Set());}}/>}
    {lostFor&&<LostDialog lead={lostFor} command={lead.command} onClose={()=>setLostFor(null)}/>}
    {moving&&<MoveDialog lead={moving.lead} to={moving.to} salesView={salesView} error={lead.error} command={lead.command} onOpenCase={()=>router.push(caseHref(moving.caseId))} onClose={()=>{setMoving(null);lead.setError("");}}/>}
    {resend&&<ResendDialog record={resend} command={lead.command} error={lead.error} onClose={()=>setResend(null)}/>}
    {adding&&<AddLeadDialog sales={people?.sales??[]} error={lead.error} command={lead.command} onClose={()=>setAdding(false)}/>}
  </main>;
}

const boardLimit=4;
const orderStatuses=orderStatusGroups.flatMap(([,statuses])=>statuses);
const Icon=({d}:{d:ReactNode})=><svg className="pb-icon" viewBox="0 0 20 20" aria-hidden="true">{d}</svg>;

/** S27 section 3.6 card: who, what they need, how to reach them, who owns it and one design badge. */
function LeadCard({record,hidden,admin,onOpen,onAssign,onResend,dragging,onDragStart,onDragEnd}:{record:SalesCase;hidden:Set<string>;admin:boolean;onOpen:(r:SalesCase)=>void;onAssign:(l:Lead)=>void;onResend:(r:SalesCase)=>void;dragging:boolean;onDragStart:()=>void;onDragEnd:()=>void}){
  const grouped=record.kind==="consultation"&&(record.request_count??0)>0,design=designBadge(record),late=design?.tone==="overdue",lead=asLead(record);
  const requests=record.request_count??0,next=nextStep(record),since=age(record.order_id?record.updated_at:record.stage_entered_at),shows=(key:CardField)=>!hidden.has(key);
  const summary=[grouped&&requests>1?`${requests} requests`:"",record.requirement_summary??""].filter(Boolean).join(" · ");
  const contact=caseName(record)!==record.customer_name?record.customer_name:record.organization_name&&record.organization_name!==record.customer_name?record.organization_name:record.contact_name&&record.contact_name!==record.customer_name?[record.contact_name,record.contact_title].filter(Boolean).join(", "):record.reference;
  /** An order whose customer has no Sales owner yet: the Admin assigns the customer's lead from here. */
  const orderOwnerless=admin&&record.order_id&&record.consultation_id&&record.version&&!record.owner_staff_id&&!closedStage(record.stage)
    ?{consultation_id:record.consultation_id,customer_id:"",full_name:record.customer_name,customer_model:record.customer_model??null,pipeline_stage:"LEAD_IN",owner_staff_id:null,version:record.version}:null;
  return <article className={`pb-card${late?" is-overdue":""}${noOwner(record)?" is-unassigned":""}${dragging?" is-dragging":""}`} draggable onDragStart={e=>{e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",record.case_id);onDragStart();}} onDragEnd={onDragEnd} onClick={e=>{if(!(e.target as HTMLElement).closest("button,a"))onOpen(record);}}>
    <div className="pb-card-head"><span className="pb-avatar" style={{background:avatarColour(record.customer_name)}} aria-hidden="true">{initials(record.customer_name)}</span>
      <div><h3><button type="button" aria-label={`${record.reference} ${record.customer_name}`} onClick={()=>onOpen(record)}>{[caseName(record),record.product].filter(Boolean).join(" - ")}</button></h3>
        {shows("contact")&&<small>{contact}</small>}</div></div>
    {shows("summary")&&summary&&<p className="pb-summary"><Icon d={<path d="M5 5h10M5 9h10M5 13h6"/>}/><span>{summary}</span></p>}
    {shows("phone")&&record.phone&&<p className="pb-meta"><Icon d={<path d="M5 3h3l1.5 3.5-2 1.2a9 9 0 0 0 4.8 4.8l1.2-2L17 12v3a2 2 0 0 1-2 2A12 12 0 0 1 3 5a2 2 0 0 1 2-2"/>}/><span>{record.phone}</span></p>}
    {shows("email")&&record.email&&<p className="pb-meta"><Icon d={<path d="M3 5.5h14v9H3zM3.5 6l6.5 5 6.5-5"/>}/><span>{record.email}</span></p>}
    {record.account_pending&&<p className="pb-pending"><span>Not activated</span>
      {admin&&record.consultation_id&&<button type="button" onClick={e=>{e.stopPropagation();onResend(record);}}>Resend link</button>}</p>}
    <footer className="pb-card-foot">
      {noOwner(record)?<span className="pb-wait">{since?`Waiting ${since}`:"No Sales yet"}</span>
        :<span className="pb-owner">{shows("owner")&&record.owner_name?<><span className="pb-avatar is-small" style={{background:avatarColour(record.owner_name)}} aria-hidden="true">{initials(record.owner_name)}</span>{record.owner_name}</>:null}</span>}
      <span className="pb-foot-right">
        {shows("badge")&&(design?<span className={`pb-badge design-${design.tone}`}>{design.label}</span>
          :next?!noOwner(record)&&<span className={`pb-badge step-${next.who}`}>{next.label}</span>
          :record.order_status&&<span className="pb-badge">{ORDER_OPTIONS[record.order_status]}</span>)}
        {((admin&&lead&&record.stage==="LEAD_IN")||orderOwnerless)&&<button type="button" className="pb-assign" onClick={()=>onAssign((lead??orderOwnerless)!)}>Assign</button>}
      </span>
    </footer>
  </article>;
}

/** A lead normally appears by itself when a customer sends a design request or order; this records a phone or Zalo enquiry. */
const SOURCES=[["Hotline","Hotline"],["Zalo","Zalo"],["Facebook","Facebook"],["Referral","Referral"],["WalkIn","Walk-in"],["Other","Other"]] as const;
function AddLeadDialog({sales,command,error,onClose}:{sales:Sales[];command:(b:Record<string,unknown>)=>Promise<boolean>;error:string;onClose:()=>void}){
  const [busy,setBusy]=useState(false),ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal();},[]);
  const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
  function save(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();
    const {customer_name,customer_email,customer_model,...fields}=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>;
    setBusy(true);void command({action:"add_lead",customer_name,customer_email,customer_model,fields}).then(ok=>{setBusy(false);if(ok)ref.current?.close();});
  }
  return <dialog ref={ref} className="pipeline-dialog lead-form" onClose={onClose} aria-labelledby="add-lead-title"><h2 id="add-lead-title">Add lead</h2>
    <p>For a customer who contacts you by phone or Zalo. A new email receives an activation link; the customer sets their own password. Fields marked * are required.</p>
    <form onSubmit={save}>
      <label>Customer name *<input name="customer_name" required maxLength={100}/></label>
      <label>Email *<input name="customer_email" type="email" required maxLength={254}/></label>
      <label>Customer type *<select name="customer_model" required defaultValue=""><option value="" disabled>Choose customer type</option><option value="BusinessBuyer">Business Buyer (B2B)</option><option value="Individual">Individual Buyer (B2C)</option></select></label>
      <label>Source<select name="source" defaultValue="Hotline"><option value="">—</option>{SOURCES.map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></label>
      <label>Company<input name="organization_name" maxLength={200}/></label>
      <label>Position<input name="contact_title" maxLength={100}/></label>
      <label>Phone<input name="contact_phone" inputMode="tel" pattern="[0-9+\(\). \-]{8,20}" maxLength={20}/></label>
      <label>Product of interest<input name="product_interest" maxLength={200}/></label>
      <label>Quantity<input name="estimated_quantity" type="number" min={1} max={1000000}/></label>
      <label>Wanted by<input name="requested_deadline" type="date" min={today}/></label>
      <label className="is-wide">Need *<textarea name="requirement_summary" required minLength={10} maxLength={200} rows={3} placeholder="What does the customer need? (10–200 characters)"/></label>
      <label className="is-wide">Assign to Sales<select name="sales_user_id" defaultValue=""><option value="">Assign later</option>{sales.map(s=><option key={s.user_id} value={s.user_id}>{s.full_name}</option>)}</select></label>
      {error&&<p role="alert" className="pipeline-error is-wide">{error}</p>}
      <div className="pipeline-dialog-actions is-wide"><button type="button" className="is-secondary" onClick={()=>ref.current?.close()}>Cancel</button>
        <button type="submit" disabled={busy}>{busy?"Saving…":"Add lead"}</button></div>
    </form>
  </dialog>;
}

/** The activation link can be sent again, also to a corrected address, until the customer has used it. */
function ResendDialog({record,command,error,onClose}:{record:SalesCase;command:(b:Record<string,unknown>)=>Promise<boolean>;error:string;onClose:()=>void}){
  const [email,setEmail]=useState(record.email??""),[busy,setBusy]=useState(false),ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal();},[]);
  return <dialog ref={ref} className="pipeline-dialog" onClose={onClose} aria-labelledby="resend-title"><h2 id="resend-title">Resend activation link</h2>
    <p>{record.customer_name} has not activated the account. Correct the email if it was typed wrong.</p>
    <form onSubmit={e=>{e.preventDefault();setBusy(true);void command({action:"resend_invite",consultation_id:record.consultation_id,email}).then(ok=>{setBusy(false);if(ok)ref.current?.close();});}}>
      <label>Email *<input type="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
      {error&&<p role="alert" className="pipeline-error">{error}</p>}
      <div className="pipeline-dialog-actions"><button type="button" className="is-secondary" onClick={()=>ref.current?.close()}>Cancel</button><button type="submit" disabled={busy}>{busy?"Sending…":"Send link"}</button></div>
    </form></dialog>;
}

/** Moving into Design & Spec needs the design route: Dony designs it (design service) or the customer brings or makes their own design. */
const REQUEST_DRIVEN=["Submitted","UnderReview","FeeProposed","Approved","Assigned","InProgress"];
/** Where the card is, what has to happen next and which steps lie before the place it was dropped. */
function Blocked({record,to,sub,reason,href}:{record:SalesCase;to:string;sub?:string;reason:string;href:string}){
  const from=place(record),a=BOARD.findIndex(c=>c.key===from.col),b=BOARD.findIndex(c=>c.key===to),next=nextStep(record);
  const subs:readonly string[]=BOARD[a]!.subs,i=subs.indexOf(from.sub);
  const between=b===a?subs.slice(i+1,Math.max(i+1,subs.indexOf(sub??""))):b>a&&to!=="lost"?[...subs.slice(i+1),...BOARD.slice(a+1,b).map(c=>c.label)]:[];
  return <><p>{reason}</p>
    <dl className="cd-blocked">
      <div><dt>Now at</dt><dd><span>{BOARD[a]!.label}</span>{from.sub&&<>{" › "}<span>{from.sub}</span></>}</dd></div>
      {next&&<div><dt>Next step</dt><dd><span>{next.label}</span>{" · "}<span>{next.who==="dony"?"Dony's turn":"Customer's turn"}</span></dd></div>}
      {between.length>0&&<div><dt>Steps in between</dt><dd>{between.map(x=><span className="cd-chip" key={x}>{x}</span>)}</dd></div>}
    </dl>
    <Link className="cd-blocked-open" href={href}>Open case</Link></>;
}
/** Says why a card cannot go where it was dropped. */
function NoticeDialog({text,onClose}:{text:ReactNode;onClose:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal();},[]);
  return <dialog ref={ref} className="pipeline-dialog cd-notice" onClose={onClose} onClick={e=>{if(e.target===ref.current)ref.current?.close();}} aria-labelledby="notice-title">
    <header><i aria-hidden="true">!</i><h2 id="notice-title">This card cannot go there</h2><button type="button" className="cd-notice-x" aria-label="Close" onClick={()=>ref.current?.close()}>×</button></header>
    <div className="cd-notice-body">{text}</div></dialog>;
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
  const[info,setInfo]=useState<Record<string,string>>({}),toDesign=target>=OPEN_PATH.indexOf("DESIGN_CONSULTATION");
  const ask=l&&toDesign?([["product_interest","Product interest","text"],["estimated_quantity","Quantity","number"],["requested_deadline","Requested deadline","date"]] as const).filter(([k])=>!(l as unknown as Record<string,unknown>)[k]):[];
  const askRoute=!!l&&toDesign&&!l.design_source;
  const filled=ask.every(([k])=>info[k]?.trim())&&(!askRoute||!!info.design_source);
  const contactOk=!needContact||hadContact||!!summary.trim(),ok=!!l&&contactOk&&filled;
  const fresh=async()=>{const r=await fetch(`/api/sales/pipeline/${lead.consultation_id}${salesView?"?scope=sales":""}`,{cache:"no-store"});const b=await r.json();return r.ok?Number(b.lead.version):null;};
  async function submit(){
    setBusy(true);
    try{
      if(needContact&&summary.trim()&&!await command({action:"interaction",consultation_id:lead.consultation_id,interaction_type:"General",channel,summary:summary.trim(),occurred_at:`${at}:00+07:00`}))return;
      if(l&&(ask.length||askRoute)){const v=await fresh();
        if(v===null||!await command({action:"edit",consultation_id:lead.consultation_id,expected_version:v,fields:{requirement_summary:l.requirement_summary??"",product_interest:info.product_interest?.trim()||l.product_interest||"",estimated_quantity:Number(info.estimated_quantity)||l.estimated_quantity||null,requested_deadline:info.requested_deadline||l.requested_deadline?.slice(0,10)||"",...(info.design_source?{design_source:info.design_source}:{})}}))return;}
      for(const stage of OPEN_PATH.slice(from+1,target+1)){
        // Quotation needs the design marked as agreed first.
        if(stage==="PROPOSAL_QUOTATION"&&l?.design_readiness!=="ReadyForQuotation"){const r=await fresh();if(r===null||!await command({action:"mark_ready",consultation_id:lead.consultation_id,expected_version:r}))return;}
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
      {(ask.length>0||askRoute)&&<fieldset><legend>Still needed *</legend>
        {ask.map(([k,label,type])=><label key={k}>{label}<input type={type} min={type==="number"?1:undefined} value={info[k]??""} onChange={e=>setInfo(v=>({...v,[k]:e.target.value}))}/></label>)}
        {askRoute&&<label>Design route<select value={info.design_source??""} onChange={e=>setInfo(v=>({...v,design_source:e.target.value}))}><option value="">—</option><option value="CustomerProvided">The customer has a design</option>{l.customer_model!=="ResellerShop"&&<option value="DonySupportRequired">Dony designs it</option>}</select></label>}</fieldset>}
    </>}
    {error&&<p role="alert" className="pipeline-error">{error}</p>}
    {needContact&&/interaction/i.test(error)&&<p className="pipeline-hint">Only a contact logged by the assigned Sales{l?.owner_name?` (${l.owner_name})`:""} counts for this move. Ask them to log it, or reassign the lead.</p>}
    <div className="pipeline-dialog-actions"><button type="button" className="is-secondary" onClick={()=>ref.current?.close()}>Cancel</button>
      {error&&<button type="button" className="is-secondary" onClick={onOpenCase}>Open case</button>}<button type="button" disabled={busy||!ok} onClick={()=>void submit()}>Move</button></div>
  </dialog>;
}

const caseName=(r:SalesCase)=>(r.customer_model==="BusinessBuyer"&&r.organization_name)||r.customer_name;
function CaseStatus({record}:{record:SalesCase}){
  return record.order_status?<span className="pipeline-badge">{ORDER_OPTIONS[record.order_status]}</span>
    :record.request_status?<StatusBadge status={record.request_status}/>:<span>Consultation</span>;
}
function MergeStatus({record}:{record:SalesCase}){
  return record.merge_status&&record.merge_status!=="Not Registered"?<StatusBadge status={record.merge_status}/>:null;
}

export function SalesCasePage({id,salesView}:{id:string;salesView:boolean}){
  useAutoRefresh();
  const params=useSearchParams();
  const state=useCase(id,salesView,params.get("by")==="order");
  const record=state?.record;
  const back=boardParams(new URLSearchParams(params));
  return <main className="sales-pipeline pipeline-case-page">
    <nav className="cd-crumbs" aria-label="Breadcrumb"><Link href={`${base(salesView)}?${back}`}>Sales Pipeline</Link>{record&&<><span>/</span><b>{record.customer_name}</b></>}</nav>
    {state?.error?<><h1>Sales case</h1><p role="alert">{state.error}</p></>:record?<>
      {(()=>{
        const head=(badge:ReactNode)=><header className="case-head"><h1>{[caseName(record),record.product].filter(Boolean).join(" - ")}</h1>
          <p><span>{record.reference}</span>{place(record).sub&&<span className="pipeline-badge">{place(record).sub}</span>}{!record.consultation_id&&<CaseStatus record={record}/>}{record.order_id&&<MergeStatus record={record}/>}{badge}</p><CopyLink/>
        </header>;
        const body=(header:ReactNode,order:OrderSlots|null)=>record.consultation_id
          ?<SalesCaseCrm key={record.case_id} id={record.consultation_id} requestId={record.request_id} admin={record.can_assign===true} salesView={salesView} converted={!!record.order_id} facts={record} column={params.get("tab")==="quote"?"quote":place(record).col} header={header} order={order}/>
          :<div className="case-main">{header}<StageBar col={place(record).col} sub="" next={nextStep(record)}/>{order?.alert}{order?.action}
            <Properties rows={[["Contact person",record.contact_name],["Sales in charge",record.owner_name],["Phone / Zalo",record.phone],["Email",record.email],["Order",order?.number],["Order total",order?.total],["Deposit",order?.deposit],["Balance",order?.balance]]}/>
            <CaseTabs initial={initialTab(place(record).col)} content={{design:order?.design,quote:order?.quote,payment:order?.payment,production:order?.production}}/>
            {record.request_id&&!salesView&&record.can_assign&&<Link href="/admin/design-requests">Review design request</Link>}</div>;
        return record.order_id?<PipelineOrderDetail id={record.order_id} salesView={salesView} render={(order,badge)=>body(head(badge),order)}/>:body(head(null),null);
      })()}
    </>:<p role="status">Loading case…</p>}
  </main>;
}
