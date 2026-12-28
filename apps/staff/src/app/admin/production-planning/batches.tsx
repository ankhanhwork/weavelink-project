import {useRef,useState} from "react";
import {avatarColour} from "../../../lib/pipeline-card";
import {useFitBoard} from "../pipeline/use-fit-board";
import {Meter} from "./overview";
import {LABEL,attention,live,tone,when,type Act,type Batch} from "./shared";

// Same board, cards and list as Sales Pipeline, so staff read one visual language.
export const COLUMNS=[["Open","col-lead",(b:Batch)=>b.status==="Open"],["Below floor","col-lost",(b:Batch)=>b.status==="Shortfall"],["Signing","col-closing",(b:Batch)=>b.status==="Signing"],["Confirmed","col-completed",(b:Batch)=>b.status==="Confirmed"],["Closed","col-closed",(b:Batch)=>!live(b)]] as const;
const sharing=(b:Batch)=>b.sew_together.filter(o=>o.fits).length;
const QUICK={attention:attention,share:(b:Batch)=>sharing(b)>0} as const;
const SORTS={closing:"Closing soonest",fill:"Most filled",size:"Largest"} as const;
type Sort=keyof typeof SORTS;
const initials=(name:string)=>name.split(/\s+/).slice(0,2).map(w=>w[0]??"").join("").toUpperCase();

export function Actions({b,act,busy}:{b:Batch;act:Act;busy:string}){
 if(!(b.can_confirm||b.can_extend||b.can_cancel))return null;
 return <div className="pp-actions">
  {b.can_confirm&&<button type="button" className="pp-btn is-primary" disabled={!!busy} onClick={()=>act(b.batch_id,"confirm")}>Confirm run</button>}
  {b.can_extend&&<button type="button" className="pp-btn" disabled={!!busy} onClick={()=>act(b.batch_id,"extend")}>Extend</button>}
  {b.can_cancel&&<button type="button" className="pp-btn is-quiet" disabled={!!busy} onClick={()=>act(b.batch_id,"cancel")}>Cancel batch</button>}
 </div>;
}

function Card({b,open}:{b:Batch;open:(id:string)=>void}){
 return <article className={`pb-card${b.status==="Shortfall"?" is-overdue":""}`} onClick={()=>open(b.batch_id)}>
  <div className="pb-card-head"><span className="pb-avatar" style={{background:avatarColour(b.name)}} aria-hidden="true">{initials(b.name)}</span>
   <div><h3><button type="button" onClick={e=>{e.stopPropagation();open(b.batch_id);}}>{b.name}</button></h3><small>{b.fabric_color}{b.material?` · ${b.material}`:""}</small></div></div>
  <Meter b={b}/>
  <p className="pp-fig"><strong>{b.ready}</strong> / {b.target}{b.reserved?<>{" · "}<span>{`+${b.reserved} waiting`}</span></>:null} · <span>{`${b.members.length} orders`}</span></p>
  <footer className="pb-card-foot"><span className="pp-when">{when(b)}</span>{sharing(b)>0&&<span className="pb-foot-right pp-pill is-attention">{`${sharing(b)} can add`}</span>}</footer>
 </article>;
}

export function Batches({rows,open,view,setView}:{rows:Batch[];open:(id:string)=>void;view:"board"|"list";setView:(v:"board"|"list")=>void}){
 const[sort,setSort]=useState<Sort>("closing"),[q,setQ]=useState(""),[quick,setQuick]=useState<keyof typeof QUICK|"">("");
 const boardRef=useRef<HTMLDivElement>(null);
 useFitBoard(boardRef);
 const text=q.trim().toLowerCase();
 const shown=rows.filter(b=>(!quick||QUICK[quick](b))&&(!text||`${b.name} ${b.sku} ${b.fabric_color} ${b.material??""}`.toLowerCase().includes(text)))
  .sort((a,b)=>sort==="closing"?a.closes_on.localeCompare(b.closes_on):sort==="fill"?b.ready/b.target-a.ready/a.target:b.target-a.target);
 return <>
  <div className="pb-bar">
   <div className="pb-views" role="group" aria-label="Layout">{([["board","Board"],["list","List"]] as const).map(([k,t])=><button key={k} type="button" aria-pressed={view===k} onClick={()=>setView(k)}>{t}</button>)}</div>
   <label className="pb-search"><span className="visually-hidden">Search</span><input type="search" placeholder="Search product or colour" value={q} onChange={e=>setQ(e.target.value)}/></label>
   <select className="pp-sort" value={sort} onChange={e=>setSort(e.target.value as Sort)} aria-label="Sort">{Object.entries(SORTS).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>
  </div>
  <div className="pb-alerts" role="group" aria-label="Quick filters">
   {([["attention","is-unassigned","Needs your decision"],["share","is-dony","Can add orders"]] as const).map(([k,cls,label])=>{const n=rows.filter(QUICK[k]).length;
    return <button key={k} type="button" className={cls} aria-pressed={quick===k} disabled={!n&&quick!==k} onClick={()=>setQuick(quick===k?"":k)}><b>{n}</b><span>{label}</span></button>;})}
  </div>
  {!rows.length?<p className="pp-empty">No batches yet. One opens when a customer joins a batch while creating an order.</p>
   :view==="board"?<div className="pb-board" ref={boardRef}>{COLUMNS.map(([title,cls,test])=>{const col=shown.filter(test);return <section key={title} className={`pb-col ${cls}`} aria-label={title}><h2><i/><b>{title}</b><span>{col.length}</span></h2>
     <div className="pb-col-body">{col.length?col.map(b=><Card key={b.batch_id} b={b} open={open}/>):<p className="pp-muted">No batches</p>}</div></section>;})}</div>
   :!shown.length?<p className="pp-empty">No batch matches.</p>
   :<div className="pipeline-table-wrap"><table className="pipeline-table"><thead><tr><th>Batch</th><th>Status</th><th>Progress</th><th>Orders</th><th>Signed</th><th>Closes</th><th>Can add</th></tr></thead><tbody>
    {shown.map(b=><tr key={b.batch_id} className="is-clickable" onClick={()=>open(b.batch_id)}>
     <td><button type="button" className="pp-link" onClick={e=>{e.stopPropagation();open(b.batch_id);}}><strong>{b.name}</strong> <span>{b.fabric_color}</span></button></td>
     <td><span className={`pp-pill ${tone(b)}`}>{LABEL[b.status]??b.status}</span></td>
     <td><div className="pp-cellmeter"><Meter b={b}/><small>{b.ready}/{b.target}</small></div></td>
     <td>{b.members.length}</td><td>{b.signed}</td><td>{when(b)}</td><td>{sharing(b)||"—"}</td></tr>)}
   </tbody></table></div>}
 </>;
}
