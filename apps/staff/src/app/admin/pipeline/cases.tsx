"use client";

import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useEffect,useRef,useState,type ReactNode} from "react";
import type {OrderState} from "../../../../../../packages/domain/orders/model";
import {DateRangeChip,TableFooter} from "../../table-kit";
import {ViewSwitch} from "../../view-switch";
import {StatusBadge} from "../../staff-status-badge";
import {PipelineOrderDetail} from "../orders/[id]/detail";
import {SalesCaseCrm} from "./pipeline";
import {ORDER_OPTIONS} from "./related-orders";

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
  ["SAMPLE_CONTRACT",["PendingContract","SampleInPreparation","SampleShipped","AwaitingDeposit"]],
  ["CLOSED_WON",["Confirmed","InProduction","Shipped","DeliveredAwaitingBalance","Completed"]],
  ["CLOSED_LOST",["Cancelled"]],
];
const filterKeys=["q","order_status","product","from","to","stage","period"] as const;
type Filters=Partial<Record<typeof filterKeys[number],string>>;
type SalesCase={
  case_id:string;kind:"request"|"order"|"consultation";reference:string;
  order_id:string|null;order_status:OrderState|null;request_id:string|null;request_status:string|null;
  consultation_id:string|null;customer_name:string;owner_name:string|null;product:string|null;stage:string;
  committed_due_at:string|null;can_assign?:boolean;
  merge_status?:"Not Registered"|"Merging"|"Merged";
};
type Results={cases:SalesCase[];total:number;stage_counts:Record<string,number>;model_counts:Record<string,number>};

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
  const [active,setActive]=useState<{id:string;byOrder:boolean;record?:SalesCase}|null>(()=>
    initial.current.get("order")?{id:initial.current.get("order")!,byOrder:true}
      :initial.current.get("case")?{id:initial.current.get("case")!,byOrder:false}:null);
  const [data,setData]=useState<Results>();
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);
  const trigger=useRef<HTMLButtonElement>(null);
  const closeButton=useRef<HTMLButtonElement>(null);
  const selection=useCase(active?.id??null,salesView,active?.byOrder);
  const current=selection?.record??active?.record;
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
  useEffect(()=>{
    const legacyLead=initial.current.get("lead");
    if(!legacyLead||initial.current.has("order")||initial.current.has("case"))return;
    const c=new AbortController();
    void read(`/api/sales/pipeline/${legacyLead}${salesView?"?scope=sales":""}`,c.signal)
      .then(detail=>{if(!c.signal.aborted)setActive(current=>current??{
        id:detail.design_requests[0]?.request_id??legacyLead,byOrder:false,
      });})
      .catch(e=>{if(!c.signal.aborted)setError(e.message);});
    return ()=>c.abort();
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
  useEffect(()=>{
    const p=new URLSearchParams(boardQuery);
    if(active)p.set(active.byOrder?"order":"case",active.id);
    history.replaceState(null,"",`${base(salesView)}?${p}`);
  },[active,boardQuery,salesView]);
  useEffect(()=>{if(active)closeButton.current?.focus();},[active]);
  const close=()=>{setActive(null);trigger.current?.focus();};
  const change=(key:keyof Filters,value:string)=>{
    setPage(1);setFilters(f=>({...f,[key]:value}));
    if(key==="q"&&/^(so|dr|crm)-/i.test(value.trim()))setView("table");
  };
  const open=(record:SalesCase,target:HTMLButtonElement)=>{
    trigger.current=target;setActive({id:record.case_id,byOrder:false,record});
  };
  const button=(record:SalesCase)=><button type="button" className="pipeline-link" onClick={e=>open(record,e.currentTarget)}>{record.reference}</button>;
  const toggleStatus=(status:OrderState)=>{
    change("order_status",(selectedStatuses.includes(status)
      ?selectedStatuses.filter(value=>value!==status)
      :[...selectedStatuses,status]).join(","));
  };
  const changeDate=(key:"from"|"to",value:string)=>{
    setPage(1);
    setFilters(current=>{
      const next={...current,[key]:value};
      return {...next,period:next.from||next.to?"custom":"all"};
    });
  };

  return <main className="sales-pipeline">
    <header className="sales-pipeline-header">
      <div><p className="admin-eyebrow">CRM / Sales</p><h1>Sales Pipeline</h1></div>
      <ViewSwitch value={view} options={["table","board"]} onChange={value=>{setView(value==="board"?"board":"table");setPage(1);}}/>
    </header>
    <nav className="pipeline-tabs pipeline-model-tabs" aria-label="Customer model">
      {models.map(([key,label])=>
        <button key={key} type="button" aria-pressed={model===key} onClick={()=>{setModel(key);setPage(1);}}>
          {label}{key&&data&&<span> {data.model_counts[key]??0}</span>}
        </button>)}
    </nav>
    <form className="pipeline-filters data-filters tb-toolbar" onSubmit={e=>e.preventDefault()}>
      <label className="tb-search"><span className="tb-label">Search</span><input type="search" maxLength={100} placeholder="Customer, request or order number" value={filters.q} onChange={e=>change("q",e.target.value)}/></label>
      {view==="table"&&<label className="tb-chip"><span className="tb-label">Stage</span><select value={filters.stage} onChange={e=>change("stage",e.target.value)}>
        <option value="">All stages</option>{stages.map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>}
      <details className="pipeline-filter-menu">
        <summary className="tb-chip"><span>Order status</span>{selectedStatuses.length>0&&<strong>{selectedStatuses.length}</strong>}</summary>
        <div className="pipeline-filter-options">
          {orderStatusGroups.map(([key,statuses])=><fieldset key={key}>
            <legend>{stageLabel[key]}</legend>
            {statuses.map(status=><label key={status}>
              <input type="checkbox" aria-label={ORDER_OPTIONS[status]} checked={selectedStatuses.includes(status)} onChange={()=>toggleStatus(status)}/>
              <span>{ORDER_OPTIONS[status]}</span>
            </label>)}
          </fieldset>)}
        </div>
      </details>
      <button className="filter-clear" type="button" disabled={!Object.values(filters).some(Boolean)} onClick={()=>{setFilters({});setPage(1);}}>Clear filters</button>
      <div className="pipeline-date-filter">
        <DateRangeChip label="Order date" from={filters.from??""} to={filters.to??""} onFrom={value=>changeDate("from",value)} onTo={value=>changeDate("to",value)}/>
        <button type="button" className="pipeline-today" aria-pressed={period==="today"} onClick={()=>{
          setPage(1);
          setFilters(current=>({...current,period:"today",from:undefined,to:undefined}));
        }}>Today</button>
      </div>
    </form>
    {error&&<p role="alert" className="pipeline-error">{error}</p>}
    {!data&&loading&&<p role="status">Loading pipeline…</p>}
    {data&&(view==="board"?<div className="pipeline-board">
      {stages.filter(([key])=>!salesView||key!=="LEAD_IN").map(([key,label])=><section className={`pipeline-column stage-${key.toLowerCase()}`} key={key} aria-label={label}>
        <h2><span>{label}</span><span>{data.stage_counts[key]??0}</span></h2>
        {data.cases.filter(record=>record.stage===key).map(record=><article className="pipeline-lead-card" key={record.case_id}>
          <h3>{button(record)}</h3><p>{record.customer_name}</p>{record.product&&<p>{record.product}</p>}
          <CaseStatus record={record}/>
          <p>Merge status: <MergeStatus record={record}/></p>
        </article>)}
        {!data.stage_counts[key]&&<p className="pipeline-empty">No cases in this stage</p>}
      </section>)}
    </div>:<div className="pipeline-table-wrap"><table className="pipeline-table">
      <thead><tr>{["Reference","Customer","Product","Stage","Status","Merge status","Assignee"].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{data.cases.map(record=><tr key={record.case_id}>
        <td>{button(record)}</td><td>{record.customer_name}</td><td>{record.product??"—"}</td>
        <td>{stageLabel[record.stage]??record.stage}</td><td><CaseStatus record={record}/></td><td><MergeStatus record={record}/></td><td>{record.owner_name??"—"}</td>
      </tr>)}{!data.cases.length&&<tr><td colSpan={7}>No cases match these filters.</td></tr>}</tbody>
    </table></div>)}
    {data&&data.total>pageSize&&<TableFooter page={page} pageSize={pageSize} total={data.total} busy={loading} onPage={setPage}/>}
    {active&&<aside className="pipeline-panel pipeline-case-preview" role="dialog" aria-modal="false" aria-labelledby="case-preview-title"
      onKeyDown={e=>{if(e.key==="Escape")close();}}>
      <header><h2 id="case-preview-title">{current?.reference??"Sales case"}</h2>
        <button type="button" ref={closeButton} className="pipeline-panel-close" aria-label="Close case preview" onClick={close}>×</button></header>
      {selection?.error?<p role="alert">{selection.error}</p>:current?<><CaseSummary record={current}/>
        <Link className="staff-order-outline" href={`${base(salesView)}/case/${current.case_id}?${boardQuery}`}>View full details</Link></>:<p role="status">Loading case…</p>}
    </aside>}
  </main>;
}

function CaseStatus({record}:{record:SalesCase}){
  return record.order_status?<span className="pipeline-badge">{ORDER_OPTIONS[record.order_status]}</span>
    :record.request_status?<StatusBadge status={record.request_status}/>:<span>Consultation</span>;
}
function MergeStatus({record}:{record:SalesCase}){
  return <StatusBadge status={record.merge_status??"Not Registered"}/>;
}
function CaseSummary({record}:{record:SalesCase}){
  return <dl className="pipeline-fields">
    <div><dt>Customer</dt><dd>{record.customer_name}</dd></div>
    <div><dt>Assignee</dt><dd>{record.owner_name??"Unassigned"}</dd></div>
    <div><dt>Stage</dt><dd>{stageLabel[record.stage]??record.stage}</dd></div>
    <div><dt>Product</dt><dd>{record.product??"—"}</dd></div>
    <div><dt>Status</dt><dd><CaseStatus record={record}/></dd></div>
    <div><dt>Merge status</dt><dd><MergeStatus record={record}/></dd></div>
    {record.request_id&&<div><dt>Design request</dt><dd>DR-{record.request_id.slice(0,8).toUpperCase()}</dd></div>}
  </dl>;
}

export function SalesCasePage({id,salesView}:{id:string;salesView:boolean}){
  useAutoRefresh();
  const params=useSearchParams();
  const state=useCase(id,salesView);
  const record=state?.record;
  const back=boardParams(new URLSearchParams(params));
  back.set("case",id);
  return <main className="sales-pipeline pipeline-case-page">
    <Link className="pipeline-link" href={`${base(salesView)}?${back}`}>Back to Sales Pipeline</Link>
    {state?.error?<><h1>Sales case</h1><p role="alert">{state.error}</p></>:record?<>
      {(()=>{
        const head=(badge:ReactNode)=><header className="case-head"><h1>{record.reference}</h1>
          <p>{!record.consultation_id&&<><span>{record.customer_name}</span>{record.product&&<span>{record.product}</span>}</>}<span className="pipeline-badge">{stageLabel[record.stage]??record.stage}</span>{!record.order_id&&<CaseStatus record={record}/>}{record.order_id&&<MergeStatus record={record}/>}{badge}</p>
        </header>;
        const body=(header:ReactNode,top:ReactNode,orderTab:ReactNode)=>record.consultation_id
          ?<SalesCaseCrm key={record.case_id} id={record.consultation_id} requestId={record.request_id} admin={record.can_assign===true} salesView={salesView} converted={!!record.order_id} header={header} top={top} orderTab={orderTab}/>
          :<>{header}{top}{orderTab}{record.request_id&&!salesView&&record.can_assign&&<Link href="/admin/design-requests">Review design request</Link>}</>;
        return record.order_id?<PipelineOrderDetail id={record.order_id} salesView={salesView} render={(top,orderTab,badge)=>body(head(badge),top,orderTab)}/>:body(head(null),null,null);
      })()}
    </>:<p role="status">Loading case…</p>}
  </main>;
}
