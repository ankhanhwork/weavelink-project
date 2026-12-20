"use client";
import {confirmDialog} from "../../../../../packages/auth/src/confirm-dialog";
import {Breadcrumbs} from "../breadcrumbs";
import { StatusBadge } from "@weavelink/auth/status-badge";
import {useEffect,useState} from "react";
import {ReorderAction,type Reorder} from "./reorder";
import { TableFooter } from "@weavelink/auth/table-footer";
type Row={order_id:string;order_number:string;product_name_snapshot:string;sku_snapshot:string;size_quantities:Record<string,number>;status:string;total_vnd:number;created_at:string;front_asset_id?:string|null;design_id:string;product_id:string;reorder:Reorder;can_cancel:boolean;can_revise:boolean};
const statuses=["AwaitingDigitalApproval","DigitalDesignApproved","SampleInPreparation","SampleShipped","PendingContract","AwaitingDeposit","Confirmed","InProduction","Shipped","DeliveredAwaitingBalance","Completed","Cancelled"];
// QA #11: customers see a plain message; codes and request IDs stay in the network response for support.
const friendly=(code?:string)=>code==="INVALID_FILTER"||code==="INVALID_INPUT"?"This filter could not be applied. Clear filters and try again.":code==="AUTHENTICATION_REQUIRED"?"Your session has ended. Please sign in again.":"We couldn't load your orders. Check your connection and try again.";
const PAGE_SIZES=[10,20,50];
export function OrderList(){const[rows,setRows]=useState<Row[]>([]),[status,setStatus]=useState(""),[q,setQ]=useState(""),[busy,setBusy]=useState(true),[error,setError]=useState(""),[page,setPage]=useState(1),[total,setTotal]=useState(0),[size,setSize]=useState(20);
 // Filters, page and rows per page live in the URL so back/refresh keep them (same as My designs).
 useEffect(()=>{const u=new URLSearchParams(location.search),p=Number(u.get("page")),n=Number(u.get("page_size"));setStatus(statuses.includes(u.get("status")??"")?u.get("status")!:"");setQ(u.get("q")??"");if(Number.isInteger(p)&&p>0)setPage(p);if(PAGE_SIZES.includes(n))setSize(n);},[]);
 useEffect(()=>{const u=new URL(location.href);for(const[k,v]of[["q",q.trim()],["status",status],["page",page>1?String(page):""],["page_size",size!==20?String(size):""]])v?u.searchParams.set(k,v):u.searchParams.delete(k);history.replaceState(null,"",u);},[q,status,page,size]);
 useEffect(()=>{const c=new AbortController();setBusy(true);setError("");const p=new URLSearchParams({page:String(page),page_size:String(size)});if(status)p.set("status",status);if(q.trim())p.set("q",q.trim());
  fetch(`/api/orders?${p}`,{cache:"no-store",signal:c.signal}).then(async r=>{const b=await r.json().catch(()=>({}));if(!r.ok)throw Error(friendly(b.error?.code));return b;}).then(b=>{setRows(b.orders);setTotal(b.total);}).catch(e=>{if(!c.signal.aborted)setError(e instanceof TypeError?friendly():e.message);}).finally(()=>{if(!c.signal.aborted)setBusy(false);});return()=>c.abort();},[status,q,page,size]);
 const filtered=Boolean(status||q.trim()),clear=()=>{setQ("");setStatus("");setPage(1);};
 const open=(o:Row)=>location.assign(`/orders/${o.order_id}`);
 return <main className="orders-page"><Breadcrumbs trail={[["My orders"]]}/><div className="dg-heading"><div className="orders-heading"><span/><h1>MY ORDERS</h1><p>Track your orders, payments and production status.</p></div><a className="dg-btn dg-primary" href="/designs?tab=saved" title="Choose a saved design to start a made-to-order order."><span className="dg-plus">+</span>Create order</a></div>
 <div className="list-filters"><label className="list-filters-grow">Order number or product<input type="search" value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder="e.g. SO-2026-0044"/></label>
  {/* Explicit values: the Vietnamese view translates option text, never the code sent to the API. */}
  <label>Status<select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
  <button type="button" className="list-clear" disabled={!filtered} onClick={clear}>Clear filters</button></div>
 <section className="orders-table">
 {error?<p role="alert" className="orders-error">{error}</p>:busy?<p role="status">Loading your orders…</p>:!rows.length?(filtered?<div className="orders-empty"><h2>No orders match your filters</h2><p>Try a different search or status.</p><button type="button" className="order-primary" onClick={clear}>Clear filters</button></div>:<div className="orders-empty"><h2>No orders yet</h2><p>Choose a saved design to start a made-to-order order.</p><a className="order-primary" href="/designs">My designs</a></div>):
 <><div className="orders-table-head"><span>Order</span><span>Product</span><span>Created</span><span>Status</span><span>Total</span><span/></div>
  {rows.map(o=><div className="orders-row is-clickable" key={o.order_id} onClick={e=>{if(!(e.target as HTMLElement).closest("a,button,summary,.row-menu"))open(o);}}>
   <a className="orders-number" href={`/orders/${o.order_id}`}>{o.order_number}</a><span className={o.front_asset_id?"orders-product has-thumb":undefined}>{o.front_asset_id&&<img src={`/api/orders/${o.order_id}/images/${o.front_asset_id}`} alt="" loading="lazy"/>}<b>{o.product_name_snapshot}</b><small>{Object.values(o.size_quantities).reduce((a,b)=>a+Number(b),0)} pcs · {o.sku_snapshot}</small></span><time>{new Date(o.created_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</time><StatusBadge status={o.status}/><b>{Number(o.total_vnd).toLocaleString("vi-VN")} VND</b>
   {/* Owner 2026-11-29: the row opens the detail; Edit/Cancel show inline only when the server allows them. */}
   <span className="orders-actions"><ReorderAction order={o} compact/>{o.can_revise&&<a className="orders-action" href={`/orders/new?design_id=${o.design_id}&order_id=${o.order_id}`}>Edit</a>}
    {o.can_cancel&&<a className="orders-action is-danger" href={`/orders/${o.order_id}#cancel`} onClick={e=>{e.preventDefault();const href=e.currentTarget.href;void confirmDialog(`Cancel order ${o.order_number}? You will be asked for a reason on the next screen before it is cancelled.`).then(ok=>{if(ok)window.location.assign(href);});}}>Cancel</a>}</span></div>)}
  <TableFooter page={page} pageSize={size} total={total} onPage={setPage} sizes={PAGE_SIZES} onSize={n=>{setSize(n);setPage(1);}} busy={busy}/></>}</section></main>;}
