"use client";
import {useEffect,useState} from "react";

// S41: DEPOSIT/BALANCE transactions with allowlisted filters kept in the URL so refresh/back preserves them.
type Row={payment_attempt_id:string;order_id:string;order_number:string;purpose:string;amount_vnd:number;status:string;created_at:string;settled_at:string|null;reconciled_at:string|null;refund_status:string;provider_reference:string};
type List={payments:Row[];total:number;page:number;page_size:number};
const keys=["purpose","status","refund_status","date_from","date_to","q","sort","page","page_size"] as const;
type Filters=Partial<Record<typeof keys[number],string>>;
const when=(t:string|null)=>t?new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
const pill=(s:string)=><span className={`staff-order-pill is-${s.toLowerCase()}`}>{s}</span>;

export function PaymentsList({initial}:{initial:Filters}){
 const[applied,setApplied]=useState<Filters>(initial),[form,setForm]=useState<Filters>(initial),[data,setData]=useState<List|null>(null),[error,setError]=useState(""),[fields,setFields]=useState<Record<string,string>>({});
 useEffect(()=>{const c=new AbortController(),p=new URLSearchParams(Object.entries(applied).filter(([,v])=>v) as [string,string][]);history.replaceState(null,"",`/admin/payments${p.size?`?${p}`:""}`);setError("");setFields({});
  fetch(`/api/admin/payments?${p}`,{cache:"no-store",signal:c.signal}).then(async r=>{const b=await r.json();if(!r.ok){setFields(b.error.field_errors??{});throw Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);}setData(b);}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[applied]);
 const set=(k:keyof Filters)=>(e:{target:{value:string}})=>setForm(f=>({...f,[k]:e.target.value}));
 const search=()=>setApplied({...form,page:"1"}),page=Number(applied.page??1),size=Number(applied.page_size??20);
 return <>
  <div className="staff-order-head"><div><h1>Payment transactions</h1><p>Track verified order deposits, balances and refunds.</p></div><p className="staff-payments-note">Payments are simulated for this classroom demo; no provider is contacted.</p></div>
  <section className="staff-order-card staff-payments-filters">
   <label>Purpose<select value={form.purpose??""} onChange={set("purpose")}><option value="">All purposes</option><option>DEPOSIT</option><option>BALANCE</option></select></label>
   <label>Status<select value={form.status??""} onChange={set("status")}><option value="">All statuses</option><option>Pending</option><option>Succeeded</option><option>Failed</option></select></label>
   <label>Refund<select value={form.refund_status??""} onChange={set("refund_status")}><option value="">Any refund</option><option>None</option><option>Pending</option><option>Succeeded</option><option>Failed</option></select></label>
   <label>From<input type="date" value={form.date_from??""} onChange={set("date_from")}/></label><label>To<input type="date" value={form.date_to??""} onChange={set("date_to")}/></label>
   <label>Order or transaction<input type="search" value={form.q??""} placeholder="SO-2026-…" onChange={set("q")} onKeyDown={e=>{if(e.key==="Enter")search();}}/></label>
   <div className="staff-payments-buttons"><button className="staff-order-outline" onClick={()=>{setForm({});setApplied({});}}>Reset filters</button><button className="staff-planning-primary" onClick={search}>Search</button></div>
   {Object.values(fields).length>0&&<p className="staff-template-error" role="alert">{Object.values(fields).join(" ")}</p>}
  </section>
  {error&&<p role="alert" className="staff-order-alert">{error}</p>}
  {!data?<p role="status">Loading transactions…</p>:<section className="staff-order-card">
   <div className="staff-planning-table"><table data-cards><thead><tr>{["Transaction","Order","Purpose","Amount (VND)","Status","Refund","Paid at","Provider reference"].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>
    {data.payments.map(p=><tr key={p.payment_attempt_id}><td><a href={`/admin/payments/${p.payment_attempt_id}`}>{p.payment_attempt_id.slice(0,8)}</a></td><td><a href={`/admin/orders/${p.order_id}`}>{p.order_number}</a></td><td><span className={`staff-payments-purpose is-${p.purpose.toLowerCase()}`}>{p.purpose}</span></td>
     <td className="is-number">{p.amount_vnd.toLocaleString("vi-VN")}</td><td>{pill(p.status)}{p.reconciled_at&&<small> · reconciled</small>}</td><td>{p.refund_status==="None"?"—":pill(p.refund_status)}</td><td>{p.status==="Succeeded"?when(p.settled_at):"—"}</td><td>{p.provider_reference}</td></tr>)}
    {!data.payments.length&&<tr><td colSpan={8} role="status">No transactions for these filters.</td></tr>}</tbody></table></div>
   <div className="staff-contract-pager"><span>Showing {data.total?`${(page-1)*size+1}–${(page-1)*size+data.payments.length}`:"0"} of {data.total}</span>
    <label>Per page<select value={String(size)} onChange={e=>setApplied(f=>({...f,page_size:e.target.value,page:"1"}))}><option>20</option><option>50</option></select></label>
    <label>Sort<select value={applied.sort??"created_at"} onChange={e=>setApplied(f=>({...f,sort:e.target.value,page:"1"}))}><option value="created_at">Newest</option><option value="amount_vnd">Amount</option><option value="status">Status</option></select></label>
    <button className="staff-order-outline" disabled={page<=1} onClick={()=>setApplied(f=>({...f,page:String(page-1)}))}>Previous</button><button className="staff-order-outline" disabled={page*size>=data.total} onClick={()=>setApplied(f=>({...f,page:String(page+1)}))}>Next</button></div>
  </section>}
  <p className="staff-order-muted">Amounts and settlement are verified on the server. Pending attempts are not revenue. Open a transaction to reconcile it or follow its refund.</p>
 </>;
}
