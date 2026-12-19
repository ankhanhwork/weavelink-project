import {useEffect,useState} from "react";
import {Meter} from "./overview";
import {LABEL,advice,attention,day,live,money,tone,when,type Act,type Batch} from "./shared";

const FILTERS=[["live","Live"],["attention","Needs attention"],["open","Open"],["signing","Signing"],["confirmed","Confirmed"],["closed","Closed"]] as const;
type Filter=typeof FILTERS[number][0];
const MATCH:Record<Filter,(b:Batch)=>boolean>={live,attention,open:b=>b.status==="Open",signing:b=>b.status==="Signing",confirmed:b=>b.status==="Confirmed",closed:b=>!live(b)};
const SORTS={closing:"Closing soonest",fill:"Most filled",size:"Largest"} as const;
type Sort=keyof typeof SORTS;
const VIEWS=[["board","Board"],["cards","Cards"],["table","Table"]] as const;
type View=typeof VIEWS[number][0];
const COLUMNS:[string,(b:Batch)=>boolean][]=[["Open",b=>b.status==="Open"],["Below floor",b=>b.status==="Shortfall"],["Signing",b=>b.status==="Signing"],["Confirmed",b=>b.status==="Confirmed"]];

function Actions({b,act,busy}:{b:Batch;act:Act;busy:string}){
 if(!(b.can_confirm||b.can_extend||b.can_cancel))return null;
 return <div className="pp-actions">
  {b.can_confirm&&<button type="button" className="pp-btn is-primary" disabled={!!busy} onClick={()=>act(b.batch_id,"confirm")}>Confirm run</button>}
  {b.can_extend&&<button type="button" className="pp-btn" disabled={!!busy} onClick={()=>act(b.batch_id,"extend")}>Extend</button>}
  {b.can_cancel&&<button type="button" className="pp-btn is-quiet" disabled={!!busy} onClick={()=>act(b.batch_id,"cancel")}>Cancel batch</button>}
 </div>;
}
const Pill=({b}:{b:Batch})=><span className={`pp-pill ${tone(b)}`}>{LABEL[b.status]??b.status}</span>;

function Card({b,open,compact}:{b:Batch;open:(id:string)=>void;compact?:boolean}){
 const note=advice(b);
 return <button type="button" className={`pp-card ${tone(b)}`} onClick={()=>open(b.batch_id)}>
  <header><span><strong>{b.name}</strong><em>{b.fabric_color}{b.material?` · ${b.material}`:""}</em></span>{!compact&&<Pill b={b}/>}</header>
  <Meter b={b}/>
  <p className="pp-fig"><strong>{b.ready}</strong> / {b.target}{b.reserved?<>{" · "}<span>{`+${b.reserved} waiting`}</span></>:null}</p>
  <p className="pp-when">{when(b)}{b.extended?" · extended":""}</p>
  {note&&!compact&&<p className="pp-note">{note}</p>}
 </button>;
}

export function Batches({rows,act,busy,open}:{rows:Batch[];act:Act;busy:string;open:(id:string)=>void}){
 const[view,setView]=useState<View>("board"),[filter,setFilter]=useState<Filter>("live"),[sort,setSort]=useState<Sort>("closing"),[q,setQ]=useState("");
 useEffect(()=>{const v=localStorage.getItem("pp-view");if(v==="board"||v==="cards"||v==="table")setView(v);},[]);
 const pick=(v:View)=>{setView(v);localStorage.setItem("pp-view",v);};
 const text=q.trim().toLowerCase();
 const shown=rows.filter(b=>MATCH[filter](b)&&(!text||`${b.name} ${b.sku} ${b.fabric_color} ${b.material??""}`.toLowerCase().includes(text)))
  .sort((a,b)=>sort==="closing"?a.closes_on.localeCompare(b.closes_on):sort==="fill"?b.ready/b.target-a.ready/a.target:b.target-a.target);
 const board=view==="board";
 return <>
  <div className="pp-toolbar">
   <div className="pp-seg" role="group" aria-label="View">{VIEWS.map(([k,t])=><button key={k} type="button" aria-pressed={view===k} onClick={()=>pick(k)}>{t}</button>)}</div>
   {!board&&<div className="pp-chips" role="group" aria-label="Filter">{FILTERS.map(([k,t])=><button key={k} type="button" aria-pressed={filter===k} onClick={()=>setFilter(k)}>{t}<em>{rows.filter(MATCH[k]).length}</em></button>)}</div>}
   <span className="pp-grow"/>
   <input type="search" placeholder="Search product or colour" value={q} onChange={e=>setQ(e.target.value)} aria-label="Search batches"/>
   <select value={sort} onChange={e=>setSort(e.target.value as Sort)} aria-label="Sort">{Object.entries(SORTS).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>
  </div>
  {!rows.length?<p className="pp-empty">No batches yet. One opens when a customer joins a batch while creating an order.</p>
   :board?<div className="pp-board">{COLUMNS.map(([title,test])=>{const col=shown.filter(b=>live(b)&&test(b));return <section key={title} className="pp-col"><h3>{title}<em>{col.length}</em></h3>{col.length?col.map(b=><Card key={b.batch_id} b={b} open={open} compact/>):<p className="pp-muted">Empty</p>}</section>;})}</div>
   :!shown.length?<p className="pp-empty">No batch matches.</p>
   :view==="cards"?<div className="pp-grid">{shown.map(b=><div key={b.batch_id} className="pp-cardwrap"><Card b={b} open={open}/><Actions b={b} act={act} busy={busy}/></div>)}</div>
   :<div className="pp-tablewrap"><table className="pp-table"><thead><tr><th>Batch</th><th>Status</th><th>Progress</th><th>Signed</th><th>Closes</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
    {shown.map(b=><tr key={b.batch_id} className={tone(b)}>
     <td><button type="button" className="pp-link" onClick={()=>open(b.batch_id)}><strong>{b.name}</strong> <span>{b.fabric_color}</span></button></td>
     <td><Pill b={b}/></td>
     <td><div className="pp-cellmeter"><Meter b={b}/><small>{b.ready}/{b.target}</small></div></td>
     <td>{b.signed}</td><td>{when(b)}</td><td><Actions b={b} act={act} busy={busy}/></td></tr>)}
   </tbody></table></div>}
 </>;
}

export function Drawer({b,act,busy,close}:{b:Batch;act:Act;busy:string;close:()=>void}){
 useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==="Escape")close();};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k);},[close]);
 const revenue=b.members.reduce((n,m)=>n+m.batch_subtotal_vnd,0),saving=b.members.reduce((n,m)=>n+m.alone_subtotal_vnd-m.batch_subtotal_vnd,0),note=advice(b);
 return <div className="pp-overlay" onClick={close}><aside className="pp-drawer" role="dialog" aria-modal="true" aria-label={b.name} onClick={e=>e.stopPropagation()}>
  <header><div><Pill b={b}/><h2>{b.name}</h2><p>{b.sku} · {b.fabric_color}{b.material?` · ${b.material}`:""}</p></div><button type="button" className="pp-x" onClick={close} aria-label="Close">×</button></header>
  {note&&<p className={`pp-note ${tone(b)}`}>{note}</p>}
  <Actions b={b} act={act} busy={busy}/>
  <Meter b={b}/>
  <dl className="pp-facts">
   <div><dt>Ready</dt><dd>{b.ready}<small>/ {b.target}</small></dd></div><div><dt>Floor</dt><dd>{b.floor}</dd></div><div><dt>Signed</dt><dd>{b.signed}</dd></div>
   <div><dt>Waiting for sample</dt><dd>{b.reserved}</dd></div><div><dt>Maximum</dt><dd>{b.maximum}</dd></div><div><dt>Orders</dt><dd>{b.members.length}</dd></div>
  </dl>
  <dl className="pp-dates">
   <div><dt>{b.status==="Open"?"Closes":"Closed"}</dt><dd>{day(b.closed_on??b.closes_on)}{b.extended?" · extended":""}</dd></div>
   {b.signing_deadline&&<div><dt>Sign by</dt><dd>{day(b.signing_deadline)}</dd></div>}
   {b.earliest_needed_by&&<div><dt>Earliest needed</dt><dd>{day(b.earliest_needed_by)}</dd></div>}
  </dl>
  <h3>Orders in this batch</h3>
  {!b.members.length?<p className="pp-muted">No active orders.</p>:<table className="pp-table is-small"><thead><tr><th>Order</th><th>Qty</th><th>State</th><th>Needed by</th></tr></thead><tbody>
   {b.members.map(m=><tr key={m.order_id}><td><a className="pp-orderlink" href={`/admin/pipeline/case/${m.order_id}?view=board`}>{m.order_number}</a></td><td>{m.quantity}</td><td>{m.state==="Reserved"?"Waiting for sample":m.state}</td><td>{day(m.needed_by)}</td></tr>)}</tbody></table>}
  {!!b.members.length&&<dl className="pp-dates"><div><dt>Revenue</dt><dd>{money(revenue)} VND</dd></div><div><dt>Customer savings</dt><dd>{money(saving)} VND</dd></div></dl>}
 </aside></div>;
}
