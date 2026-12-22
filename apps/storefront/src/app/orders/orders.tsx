"use client";
import {confirmDialog} from "../../../../../packages/auth/src/confirm-dialog";
import {Breadcrumbs} from "../breadcrumbs";
import {Seam} from "../home/seam";
import { StatusBadge } from "@weavelink/auth/status-badge";
import {useEffect,useState} from "react";
import {ReorderAction,type Reorder} from "./reorder";
import { TableFooter } from "@weavelink/auth/table-footer";
type Row={order_id:string;order_number:string;product_name_snapshot:string;sku_snapshot:string;size_quantities:Record<string,number>;status:string;total_vnd:number;created_at:string;front_asset_id?:string|null;design_id:string;product_id:string;reorder:Reorder;can_cancel:boolean;can_revise:boolean};
const statuses=["AwaitingDigitalApproval","DigitalDesignApproved","SampleInPreparation","SampleShipped","PendingContract","AwaitingDeposit","Confirmed","InProduction","Shipped","DeliveredAwaitingBalance","Completed","Cancelled"];
// The S35 lifecycle in six steps a Customer recognises; each status sits on one step (Completed = all done).
const phases=["Sample","Contract","Deposit","Production","Delivery"];
const phaseOf:Record<string,number>={AwaitingDigitalApproval:0,DigitalDesignApproved:0,SampleInPreparation:0,SampleShipped:0,PendingContract:1,AwaitingDeposit:2,Confirmed:3,InProduction:3,Shipped:4,DeliveredAwaitingBalance:4,Completed:5};
// Who moves the order next, from the S35 action table: the Customer's own actions open on the order page.
const yourTurn:Record<string,string>={AwaitingDigitalApproval:"Approve the digital design",SampleShipped:"Check and approve the sample",PendingContract:"Review the contract",AwaitingDeposit:"Pay the deposit",Shipped:"Confirm you received it",DeliveredAwaitingBalance:"Pay the remaining balance"};
const donyTurn:Record<string,string>={DigitalDesignApproved:"Dony will prepare your sample",SampleInPreparation:"Dony is making your sample",Confirmed:"Confirmed · waiting for production",InProduction:"Dony is sewing your order",Completed:"Delivered and paid",Cancelled:"This order was cancelled"};
// A contract can be reviewed only once Dony has generated it.
const turn=(o:{status:string;contract_ready?:boolean;delivery_verified?:boolean})=>o.status==="PendingContract"&&!o.contract_ready?{wait:"Dony is preparing your contract"}:o.status==="Shipped"&&!o.delivery_verified?{wait:"Your order is on the way"}:{you:yourTurn[o.status],wait:donyTurn[o.status]};
// QA #11: customers see a plain message; codes and request IDs stay in the network response for support.
const friendly=(code?:string)=>code==="INVALID_FILTER"||code==="INVALID_INPUT"?"This filter could not be applied. Clear filters and try again.":code==="AUTHENTICATION_REQUIRED"?"Your session has ended. Please sign in again.":"We couldn't load your orders. Check your connection and try again.";
const PAGE_SIZES=[10,20,50];
export function OrderList(){const[rows,setRows]=useState<Row[]>([]),[status,setStatus]=useState(""),[q,setQ]=useState(""),[busy,setBusy]=useState(true),[error,setError]=useState(""),[page,setPage]=useState(1),[total,setTotal]=useState(0),[size,setSize]=useState(20);
 // Filters, page and rows per page live in the URL so back/refresh keep them (same as My designs).
 useEffect(()=>{const u=new URLSearchParams(location.search),p=Number(u.get("page")),n=Number(u.get("page_size"));setStatus(statuses.includes(u.get("status")??"")?u.get("status")!:"");setQ(u.get("q")??"");if(Number.isInteger(p)&&p>0)setPage(p);if(PAGE_SIZES.includes(n))setSize(n);},[]);
 useEffect(()=>{const u=new URL(location.href);for(const[k,v]of[["q",q.trim()],["status",status],["page",page>1?String(page):""],["page_size",size!==20?String(size):""]])v?u.searchParams.set(k,v):u.searchParams.delete(k);history.replaceState(null,"",u);},[q,status,page,size]);
 useEffect(()=>{const c=new AbortController();setBusy(true);setError("");const p=new URLSearchParams({page:String(page),page_size:String(size)});if(status)p.set("status",status);if(q.trim())p.set("q",q.trim());
  fetch(`/api/orders?${p}`,{cache:"no-store",signal:c.signal}).then(async r=>{const b=await r.json().catch(()=>({}));if(!r.ok)throw Error(friendly(b.error?.code));return b;}).then(b=>{if(c.signal.aborted)return;const last=Math.max(1,Math.ceil(b.total/b.page_size));if(b.page>last){setPage(last);return;}setRows(b.orders);setTotal(b.total);setBusy(false);}).catch(e=>{if(!c.signal.aborted){setError(e instanceof TypeError?friendly():e.message);setBusy(false);}});return()=>c.abort();},[status,q,page,size]);
 const filtered=Boolean(status||q.trim()),clear=()=>{setQ("");setStatus("");setPage(1);};
 const open=(o:Row)=>location.assign(`/orders/${o.order_id}`);
 const waiting=rows.filter(o=>turn(o).you).length;
 return <main className="orders-page"><div className="list-hero"><Breadcrumbs trail={[["My orders"]]}/><div className="dg-heading"><div className="orders-heading"><p className="list-kicker"><span/>My account</p><h1>My orders</h1><p>Every order from design to delivery, and the step that is yours to take.</p><p><a href="/quote-requests">My quote requests</a></p></div><a className="dg-btn dg-primary" href="/designs?tab=saved" title="Choose a saved design to start a made-to-order order."><span className="dg-plus">+</span>Create order</a></div><div className="list-filters"><label className="list-filters-grow">Order number or product<input type="search" value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder="e.g. SO-2026-0044"/></label>
  {/* Explicit values: the Vietnamese view translates option text, never the code sent to the API. */}
  <label>Status<select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
  <button type="button" className="list-clear" disabled={!filtered} onClick={clear}>Clear filters</button></div>
 <div className="list-hero-seam"><Seam color="#F5F6FC" below /></div></div>
 {!busy&&!error&&waiting>0&&<p className="ol-waiting" role="status"><b>{waiting}</b> <span>{waiting===1?"order on this page needs you":"orders on this page need you"}</span></p>}
 <section className="ol-list" aria-busy={busy}>
 {error?<p role="alert" className="orders-error">{error}</p>:busy?<div role="status" className="ol-loading"><span className="visually-hidden">Loading your orders…</span>{[0,1,2].map(i=><div key={i} className="ol-ghost"/>)}</div>:!rows.length?(filtered?<div className="orders-empty"><h2>No orders match your filters</h2><p>Try a different search or status.</p><button type="button" className="order-primary" onClick={clear}>Clear filters</button></div>:<div className="orders-empty"><h2>No orders yet</h2><p>Choose a saved design to start a made-to-order order.</p><a className="order-primary" href="/designs">My designs</a></div>):
 <>{rows.map(o=>{const step=phaseOf[o.status]??-1,{you,wait}=turn(o),pcs=Object.values(o.size_quantities).reduce((a,b)=>a+Number(b),0);
  return <article className={`ol-card${you?" is-yours":""}${o.status==="Cancelled"?" is-cancelled":""}`} key={o.order_id} onClick={e=>{if(!(e.target as HTMLElement).closest("a,button,summary,.row-menu"))open(o);}}>
   <div className="ol-thumb">{o.front_asset_id?<img src={`/api/orders/${o.order_id}/images/${o.front_asset_id}`} alt="" loading="lazy"/>:<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M17 8h14l9 6-4 8-4-2v20H16V20l-4 2-4-8z" fill="none" stroke="#06104A" strokeWidth="2" strokeLinejoin="round"/><path d="M19 8c1 4 9 4 10 0" fill="none" stroke="#0000FE" strokeWidth="2" strokeDasharray="2 3"/></svg>}</div>
   <div className="ol-main">
    <div className="ol-top"><a className="orders-number" href={`/orders/${o.order_id}`}>{o.order_number}</a><StatusBadge status={o.status}/></div>
    <p className="ol-product"><b>{o.product_name_snapshot}</b><small>{pcs} pcs · {o.sku_snapshot}</small></p>
    {step>=0?<ol className="ol-track" aria-label={`Progress: step ${Math.min(step+1,5)} of 5`}>{phases.map((name,i)=><li key={name} data-state={i<step?"done":i===step?"now":"next"}><span>{name}</span></li>)}</ol>:<p className="ol-cancelled">{donyTurn.Cancelled}</p>}
   </div>
   <div className="ol-side">
    <b className="ol-total">{Number(o.total_vnd).toLocaleString("vi-VN")} VND</b>
    <time dateTime={o.created_at}>{new Date(o.created_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",dateStyle:"short",timeStyle:"short"})}</time>
    {you?<a className="ol-next" href={`/orders/${o.order_id}`}><small>Your turn</small>{you}<span aria-hidden="true">→</span></a>:o.status!=="Cancelled"&&wait?<p className="ol-wait">{wait}</p>:null}
    {/* Owner 2026-11-29: the card opens the detail; Edit/Cancel show only when the server allows them. */}
    <span className="orders-actions"><ReorderAction order={o} compact/>{o.can_revise&&<a className="orders-action" href={`/orders/new?design_id=${o.design_id}&order_id=${o.order_id}`}>Edit</a>}
     {o.can_cancel&&<a className="orders-action is-danger" href={`/orders/${o.order_id}#cancel`} onClick={e=>{e.preventDefault();const href=e.currentTarget.href;void confirmDialog(`Cancel order ${o.order_number}? You will be asked for a reason on the next screen before it is cancelled.`).then(ok=>{if(ok)window.location.assign(href);});}}>Cancel</a>}</span>
   </div></article>;})}
  <TableFooter page={page} pageSize={size} total={total} onPage={setPage} sizes={PAGE_SIZES} onSize={n=>{setSize(n);setPage(1);}} busy={busy}/></>}</section></main>;}
