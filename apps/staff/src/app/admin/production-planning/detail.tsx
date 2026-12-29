"use client";
import Link from "next/link";
import {useState} from "react";
import {Actions} from "./batches";
import {Meter} from "./overview";
import {LABEL,advice,day,money,tone,type Act,type Batch} from "./shared";
import {useBatches} from "./use-batches";

const STEPS=["Open","Signing","Confirmed","Completed"];
const PAID=["Confirmed","InProduction","Shipped","DeliveredAwaitingBalance","Completed"];
/** What the order still owes the batch: the registration alone does not say whether the contract is signed and the deposit paid. */
const owes=(m:{state:string;order_status:string},batch:string)=>m.state==="Reserved"?["Open","Shortfall"].includes(batch)?"Waiting for sample":"Missed this batch, customer decides":PAID.includes(m.order_status)?"Signed and paid":m.order_status==="AwaitingDeposit"?"Signed, deposit unpaid":m.state==="Left"||m.state==="Expired"?m.state:"Contract not signed";
const orderLink=(id:string)=>`/admin/pipeline/case/${id}?view=board`;

/** One batch on its own page, laid out like a Sales Pipeline case. */
export function BatchDetail({id}:{id:string}){
 const{rows,error,busy,act}=useBatches();
 const b=rows?.find(x=>x.batch_id===id);
 return <main className="sales-pipeline pipeline-case-page">
  <nav className="cd-crumbs" aria-label="Breadcrumb"><Link href="/admin/production-planning">Production planning</Link>{b&&<><span>/</span><b>{b.name}</b></>}</nav>
  {error&&<p role="alert" className="pp-alert">{error}</p>}
  {!rows?<p role="status">Loading…</p>:!b?<p role="alert">Batch not found.</p>:<Body b={b} act={act} busy={busy} actions={<Actions b={b} act={act} busy={busy}/>}/>}
 </main>;
}

function Body({b,actions,act,busy}:{b:Batch;actions:React.ReactNode;act:Act;busy:string}){
 const[tab,setTab]=useState<"orders"|"share"|"value">("orders");
 const at=STEPS.indexOf(b.status),note=advice(b);
  const facts:[string,React.ReactNode][]=[["Ready",`${b.ready} / ${b.target}`],["Floor",b.floor],["Signed",b.signed],["Waiting for sample",b.reserved],["Maximum",b.maximum],
  [b.status==="Open"?"Closes":"Closed",day(b.closed_on??b.closes_on)],["Sign by",b.signing_deadline?day(b.signing_deadline):"Set when the batch closes"],["Earliest needed",b.earliest_needed_by?day(b.earliest_needed_by):"—"]];
 const paid=b.members.filter(m=>PAID.includes(m.order_status)).length;
 const addable=b.sew_together.filter(o=>o.fits);
 return <div className="case-main">
  <header className="case-head"><h1>{b.name}</h1><p><span>{b.sku} · {b.fabric_color}{b.material?` · ${b.material}`:""}</span><span className={`pp-pill ${tone(b)}`}>{LABEL[b.status]??b.status}</span>{b.extended&&<span className="pp-pill">Extended</span>}</p></header>
  <section className="cd-stage" aria-label="Batch stage">
   {at<0?<p className="cd-lost">{LABEL[b.status]??b.status}</p>:<ol className="cd-bar">{STEPS.map((s,i)=><li key={s} data-state={i<at?"done":i===at?"now":"todo"} aria-current={i===at?"step":undefined}><i/><span>{s}</span></li>)}</ol>}
   <Meter b={b}/>
   {note&&<p className="cd-now">{note}</p>}
   {actions}
  </section>
  <dl className="cd-props">{facts.map(([label,v])=><div key={label}><dt>{label}</dt><dd>{v}</dd></div>)}</dl>
  {b.status==="Signing"&&<p className="pp-note">{`${paid} of ${b.members.length} orders signed and paid. Every order signs by ${b.signing_deadline?day(b.signing_deadline):"the signing date"}; when you confirm, unsigned orders expire and are cancelled.`}</p>}
  <div className="pipeline-tabs" role="tablist" aria-label="Batch details">{([["orders","Orders in this batch",b.members.length],["share","Extra orders",b.added.length+addable.length],["value","Value",0]] as const).map(([k,t,n])=>
   <button key={k} type="button" role="tab" aria-selected={tab===k} onClick={()=>setTab(k)}>{t}{n?<small className="cd-count">{n}</small>:null}</button>)}</div>
  <div role="tabpanel">
   {tab==="orders"&&(!b.members.length?<p className="pp-empty">No active orders.</p>:<div className="pipeline-table-wrap"><table className="pipeline-table"><thead><tr><th>Order</th><th>Qty</th><th>State</th><th>Needed by</th><th>Batch price</th><th>Customer saves</th></tr></thead><tbody>
    {b.members.map(m=><tr key={m.order_id}><td><Link className="pp-orderlink" href={orderLink(m.order_id)}>{m.order_number}</Link></td><td>{m.quantity}</td><td>{owes(m,b.status)}</td><td>{day(m.needed_by)}</td><td>{money(m.batch_subtotal_vnd)} VND</td><td>{money(m.alone_subtotal_vnd-m.batch_subtotal_vnd)} VND</td></tr>)}</tbody></table></div>)}
   {tab==="share"&&<><p className="pp-muted">Paid orders of the same product, fabric and colour. The customer's price and due date stay the same.</p>
    {!!b.added.length&&<><h3 className="pp-sub">{`Added to this run · ${b.added.length}`}</h3><div className="pipeline-table-wrap"><table className="pipeline-table"><thead><tr><th>Order</th><th>Qty</th><th>Due</th><th>Run delivers</th><th>Fit</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
     {b.added.map(o=><tr key={o.order_id}><td><Link className="pp-orderlink" href={orderLink(o.order_id)}>{o.order_number}</Link></td><td>{o.quantity}</td><td>{day(o.due)}</td><td>{o.run_delivery?day(o.run_delivery):"—"}</td><td><span className={`pp-pill ${o.fits?"is-ok":"is-attention"}`}>{o.fits?"In time":o.delays_batch?"Would delay the batch":"Too late"}</span></td>
      <td>{o.order_status==="Confirmed"&&<button type="button" className="pp-btn is-quiet" disabled={!!busy} onClick={()=>act(b.batch_id,"remove-order",o.order_id)}>Remove</button>}</td></tr>)}</tbody></table></div>
     {!!addable.length&&<h3 className="pp-sub">Can be added</h3>}</>}
    {!addable.length?!b.added.length&&<p className="pp-empty">No order can be added to this batch.</p>:<div className="pipeline-table-wrap"><table className="pipeline-table"><thead><tr><th>Order</th><th>Qty</th><th>Due</th><th>Run delivers</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
     {addable.map(o=><tr key={o.order_id}><td><Link className="pp-orderlink" href={orderLink(o.order_id)}>{o.order_number}</Link></td><td>{o.quantity}</td><td>{day(o.due)}</td><td>{day(o.run_delivery)}</td><td><button type="button" className="pp-btn is-primary" disabled={!!busy} onClick={()=>act(b.batch_id,"add-order",o.order_id)}>Add to this run</button></td></tr>)}</tbody></table></div>}</>}
   {tab==="value"&&<div className="pp-pair-cards">
    <section className="pp-panel pp-value"><header><h2>Dony's saving</h2></header><p className="pp-pair"><strong>{money(b.value.dony_saving_vnd)} VND</strong></p>
     <dl><div><dt>{`${b.value.avoided_setups} setups avoided`}</dt><dd>{money(b.value.setup_saving_vnd)} VND</dd></div><div><dt>Fabric lot saving</dt><dd>{money(b.value.fabric_saving_vnd)} VND</dd></div><div><dt>Coordination cost</dt><dd>-{money(b.value.coordination_cost_vnd)} VND</dd></div></dl>
     <p className="pp-muted">Estimate from saved parameters.</p></section>
    <section className="pp-panel"><header><h2>Customers' saving</h2></header><p className="pp-bignum">{money(b.value.customer_saving_vnd)} VND</p>
     <dl className="pp-lines"><div><dt>Revenue in this batch</dt><dd>{money(b.value.revenue_vnd)} VND</dd></div><div><dt>Orders</dt><dd>{b.value.orders}</dd></div></dl></section></div>}
  </div>
 </div>;
}
