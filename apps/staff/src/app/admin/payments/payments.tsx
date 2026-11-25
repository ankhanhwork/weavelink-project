"use client";
import { RowMenu, TableFooter } from "../../table-kit";
import {useEffect,useState} from "react";
import { StatusBadge } from "@weavelink/auth/status-badge";

// S41: DEPOSIT/BALANCE transactions with allowlisted filters kept in the URL so refresh/back preserves them.
type Row={payment_attempt_id:string;order_id:string;order_number:string;purpose:string;amount_vnd:number;status:string;created_at:string;settled_at:string|null;reconciled_at:string|null;refund_status:string;provider_reference:string};
type List={payments:Row[];total:number;page:number;page_size:number};
const keys=["purpose","status","refund_status","date_from","date_to","q","sort","page","page_size"] as const;
type Filters=Partial<Record<typeof keys[number],string>>;
const when=(t:string|null)=>t?new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
const pill=(s:string)=><StatusBadge status={s}/>;

export function PaymentsList({initial}:{initial:Filters}){
 const[applied,setApplied]=useState<Filters>(initial),[form,setForm]=useState<Filters>(initial),[data,setData]=useState<List|null>(null),[error,setError]=useState(""),[fields,setFields]=useState<Record<string,string>>({});
 useEffect(()=>{const c=new AbortController(),p=new URLSearchParams(Object.entries(applied).filter(([,v])=>v) as [string,string][]);history.replaceState(null,"",`/admin/payments${p.size?`?${p}`:""}`);setError("");setFields({});
  fetch(`/api/admin/payments?${p}`,{cache:"no-store",signal:c.signal}).then(async r=>{const b=await r.json();if(!r.ok){setFields(b.error.field_errors??{});throw Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);}setData(b);}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[applied]);
 // Filters apply after typing pauses or a select changes; paging and sort keep their own state.
 useEffect(()=>{const t=setTimeout(()=>setApplied(a=>(["purpose","status","refund_status","date_from","date_to","q"] as const).every(k=>(form[k]??"")===(a[k]??""))?a:{...a,...form,sort:a.sort,page_size:a.page_size,page:"1"}),400);return()=>clearTimeout(t);},[form]);
 const set=(k:keyof Filters)=>(e:{target:{value:string}})=>setForm(f=>({...f,[k]:e.target.value}));
 const search=()=>setApplied({...form,page:"1"}),page=Number(applied.page??1),size=Number(applied.page_size??20);
 return <>
  <div className="staff-order-head"><div><h1>Payment transactions</h1><p>Track verified order deposits, balances and refunds.</p></div><p className="staff-payments-note">Payments are simulated for this classroom demo; no provider is contacted.</p></div>
  <section className="staff-order-card staff-payments-filters tb-toolbar">
   <label className="tb-search"><span className="tb-label">Order or transaction</span><input type="search" value={form.q??""} placeholder="Order or transaction" onChange={set("q")} onKeyDown={e=>{if(e.key==="Enter")search();}}/></label>
   <label className="tb-chip tb-ico-tag"><span className="tb-label">Purpose</span><select value={form.purpose??""} onChange={set("purpose")}><option value="">All purposes</option><option>DEPOSIT</option><option>BALANCE</option></select></label>
   <label className="tb-chip tb-ico-flag"><span className="tb-label">Status</span><select value={form.status??""} onChange={set("status")}><option value="">All statuses</option><option>Pending</option><option>Succeeded</option><option>Failed</option></select></label>
   <label className="tb-chip tb-ico-refund"><span className="tb-label">Refund</span><select value={form.refund_status??""} onChange={set("refund_status")}><option value="">Any refund</option><option>None</option><option>Pending</option><option>Succeeded</option><option>Failed</option></select></label>
   <label className="tb-chip tb-prefix tb-ico-calendar"><span className="tb-label">From</span><input type="date" value={form.date_from??""} onChange={set("date_from")}/></label><label className="tb-chip tb-prefix tb-ico-calendar"><span className="tb-label">To</span><input type="date" value={form.date_to??""} onChange={set("date_to")}/></label>
   <label className="tb-chip tb-prefix tb-ico-sort"><span className="tb-label">Sort</span><select value={applied.sort??"created_at"} onChange={e=>setApplied(f=>({...f,sort:e.target.value,page:"1"}))}><option value="created_at">Newest</option><option value="amount_vnd">Amount</option><option value="status">Status</option></select></label><div className="staff-payments-buttons"><button className="staff-order-outline filter-clear" onClick={()=>{setForm({});setApplied({});}}>Clear filters</button></div>
   {Object.values(fields).length>0&&<p className="staff-template-error" role="alert">{Object.values(fields).join(" ")}</p>}
  </section>
  {error&&<p role="alert" className="staff-order-alert">{error}</p>}
  {!data?<p role="status">Loading transactions…</p>:<section className="staff-order-card">
   <div className="staff-planning-table"><table data-cards><thead><tr>{["Transaction","Order","Purpose","Amount (VND)","Status","Refund","Paid at","Provider reference"].map(h=><th key={h} scope="col">{h}</th>)}<th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead><tbody>
    {data.payments.map(p=><tr key={p.payment_attempt_id}><td><a href={`/admin/payments/${p.payment_attempt_id}`}>{p.payment_attempt_id.slice(0,8)}</a></td><td><a href={`/admin/orders/${p.order_id}`}>{p.order_number}</a></td><td><span className={`staff-payments-purpose is-${p.purpose.toLowerCase()}`}>{p.purpose}</span></td>
     <td className="is-number">{p.amount_vnd.toLocaleString("vi-VN")}</td><td>{pill(p.status)}{p.reconciled_at&&<small> · reconciled</small>}</td><td>{p.refund_status==="None"?"—":pill(p.refund_status)}</td><td>{p.status==="Succeeded"?when(p.settled_at):"—"}</td><td>{p.provider_reference}</td><td className="data-table-menu"><RowMenu><a href={`/admin/payments/${p.payment_attempt_id}`}>Open transaction</a><a href={`/admin/orders/${p.order_id}`}>Open order</a></RowMenu></td></tr>)}
    {!data.payments.length&&<tr><td colSpan={8} role="status">No transactions for these filters.</td></tr>}</tbody></table></div>
   <TableFooter page={page} pageSize={size} total={data.total} sizes={[20,50]} onSize={n=>setApplied(f=>({...f,page_size:String(n),page:"1"}))} onPage={p=>setApplied(f=>({...f,page:String(p)}))}/>
  </section>}
  <p className="staff-order-muted">Amounts and settlement are verified on the server. Pending attempts are not revenue. Open a transaction to reconcile it or follow its refund.</p>
 </>;
}
