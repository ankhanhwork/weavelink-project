"use client";
import { StatusBadge } from "@weavelink/auth/status-badge";
import {useEffect,useState} from "react";
import { TableFooter } from "@weavelink/auth/table-footer";
import { RowMenu } from "@weavelink/auth/row-menu";
type Row={order_id:string;order_number:string;product_name_snapshot:string;sku_snapshot:string;size_quantities:Record<string,number>;status:string;total_vnd:number;created_at:string;design_id:string;can_cancel:boolean;can_revise:boolean};
const statuses=["AwaitingDigitalApproval","DigitalDesignApproved","SampleInPreparation","SampleShipped","PendingContract","AwaitingDeposit","Confirmed","InProduction","Shipped","DeliveredAwaitingBalance","Completed","Cancelled"];
// QA #11: customers see a plain message; codes and request IDs stay in the network response for support.
const friendly=(code?:string)=>code==="INVALID_FILTER"||code==="INVALID_INPUT"?"This filter could not be applied. Clear filters and try again.":code==="AUTHENTICATION_REQUIRED"?"Your session has ended. Please sign in again.":"We couldn't load your orders. Check your connection and try again.";
export function OrderList(){const[rows,setRows]=useState<Row[]>([]),[status,setStatus]=useState(""),[q,setQ]=useState(""),[busy,setBusy]=useState(true),[error,setError]=useState(""),[page,setPage]=useState(1),[total,setTotal]=useState(0);
 useEffect(()=>{const c=new AbortController();setBusy(true);setError("");const p=new URLSearchParams({page:String(page)});if(status)p.set("status",status);if(q.trim())p.set("q",q.trim());
  fetch(`/api/orders?${p}`,{cache:"no-store",signal:c.signal}).then(async r=>{const b=await r.json().catch(()=>({}));if(!r.ok)throw Error(friendly(b.error?.code));return b;}).then(b=>{setRows(b.orders);setTotal(b.total);}).catch(e=>{if(!c.signal.aborted)setError(e instanceof TypeError?friendly():e.message);}).finally(()=>{if(!c.signal.aborted)setBusy(false);});return()=>c.abort();},[status,q,page]);
 const filtered=Boolean(status||q.trim()),clear=()=>{setQ("");setStatus("");setPage(1);};
 const open=(o:Row)=>location.assign(`/orders/${o.order_id}`);
 return <main className="orders-page"><nav className="catalog-breadcrumb"><a href="/">Home</a><span>/ My orders</span></nav><div className="orders-heading"><span/><h1>MY ORDERS</h1><p>Track your orders, payments and production status.</p></div>
 <section className="orders-table"><div className="orders-filters"><label>Search order ID or product<input value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder="Order number or product"/></label>
  {/* Explicit values: the Vietnamese view translates option text, never the code sent to the API. */}
  <label>Status<select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All</option>{statuses.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
  {filtered&&<button type="button" className="order-link orders-clear" onClick={clear}>Clear filters</button>}</div>
 {error?<p role="alert" className="orders-error">{error}</p>:busy?<p role="status">Loading your orders…</p>:!rows.length?(filtered?<div className="orders-empty"><h2>No orders match your filters</h2><p>Try a different search or status.</p><button type="button" className="order-primary" onClick={clear}>Clear filters</button></div>:<div className="orders-empty"><h2>No orders yet</h2><p>Choose a saved design to start a made-to-order order.</p><a className="order-primary" href="/designs">My designs</a></div>):
 <><div className="orders-table-head"><span>ORDER</span><span>PRODUCT</span><span>CREATED</span><span>STATUS</span><span>TOTAL</span><span/></div>
  {rows.map(o=><div className="orders-row is-clickable" key={o.order_id} onClick={e=>{if(!(e.target as HTMLElement).closest("a,button,summary,.row-menu"))open(o);}}>
   <a className="orders-number" href={`/orders/${o.order_id}`}>{o.order_number}</a><span><b>{o.product_name_snapshot}</b><small>{Object.values(o.size_quantities).reduce((a,b)=>a+Number(b),0)} pcs · {o.sku_snapshot}</small></span><time>{new Date(o.created_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</time><StatusBadge status={o.status}/><b>{Number(o.total_vnd).toLocaleString("vi-VN")} VND</b>
   {/* Member decision 2026-11-23: View details always; Edit/Cancel only when the server allows them (no hide/delete). */}
   <RowMenu label={`Actions for ${o.order_number}`}><a href={`/orders/${o.order_id}`}>View details</a>
    {o.can_revise&&<a href={`/orders/new?design_id=${o.design_id}&order_id=${o.order_id}`}>Edit order</a>}
    {o.can_cancel&&<a className="row-menu-danger" href={`/orders/${o.order_id}#cancel`}>Cancel order</a>}</RowMenu></div>)}
  <TableFooter page={page} pageSize={20} total={total} onPage={setPage}/></>}</section></main>;}
