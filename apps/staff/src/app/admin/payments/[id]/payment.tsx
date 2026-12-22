"use client";
import {confirmDialog} from "../../../../../../../packages/auth/src/confirm-dialog";
import {useEffect,useRef,useState} from "react";
import { StatusBadge } from "../../../staff-status-badge";

// S42: one transaction, its reconciliation and refund. Refund amounts are server-derived (full captured amount).
type Detail={payment:{payment_attempt_id:string;order_id:string;purpose:string;amount_vnd:number;status:string;created_at:string;settled_at:string|null;reconciled_at:string|null;reconciled_by:string|null;reconciliation_note:string|null;provider_reference:string};
 order:{order_id:string;order_number:string;status:string;version:number;buyer_legal_name:string};refunds:{refund_id:string;amount_vnd:number;status:string;requested_at:string;settled_at:string|null;failure_reason:string|null}[];
 events:{event_type:string;details:Record<string,unknown>;created_at:string}[];summary:{received_vnd:number;refunded_vnd:number;outstanding_refund_vnd:number};can_reconcile:boolean;can_request_refund:boolean};
const vnd=(n:number)=>`${n.toLocaleString("vi-VN")} VND`;
const when=(t:string|null)=>t?new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
const pill=(s:string)=><StatusBadge status={s}/>;
const label=(t:string)=>t.replace(/([a-z])([A-Z])/g,"$1 $2");

export function PaymentDetail({id}:{id:string}){
 const[data,setData]=useState<Detail|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0),[outcome,setOutcome]=useState("Succeeded"),[note,setNote]=useState(""),[failure,setFailure]=useState("");
 const key=useRef<{payload:string;key:string}|null>(null);
 useEffect(()=>{fetch(`/api/admin/payments/${id}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);setData(b);}).catch(e=>setError(e.message));},[id,refresh]);
 async function post(url:string,body:Record<string,unknown>,confirm?:string){if(confirm&&!await confirmDialog(confirm))return;
  const payload=JSON.stringify(body);if(key.current?.payload!==payload)key.current={payload,key:crypto.randomUUID()};// a retry reuses the key only for the identical request
  setBusy(true);setError("");try{const r=await fetch(url,{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":key.current.key},body:payload}),b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message}`);key.current=null;setNote("");setFailure("");setRefresh(x=>x+1);}
  catch(e){setError(e instanceof Error?e.message:"Action failed.");setRefresh(x=>x+1);}finally{setBusy(false);}}
 if(!data)return <p role={error?"alert":"status"}>{error||"Loading transaction…"}</p>;
 const {payment:p,order:o,refunds,summary:s}=data,latest=refunds.at(-1),orderAct=(body:Record<string,unknown>,confirm?:string)=>post(`/api/admin/orders/${o.order_id}/actions`,{...body,expected_version:o.version},confirm);
 return <>
  <div className="staff-order-head"><div><h1>Payment {p.payment_attempt_id.slice(0,8)} {pill(p.status)} {latest&&pill(`Refund · ${latest.status}`)}</h1><p>Order <a href={`/admin/orders/${o.order_id}`}>{o.order_number}</a> · {o.status} · {o.buyer_legal_name}</p></div><a className="staff-order-outline staff-payments-open" href={`/admin/orders/${o.order_id}`}>Open order {o.order_number}</a></div>
  {error&&<p role="alert" className="staff-order-alert">{error}</p>}
  <div className="staff-planning-layout">
   <div className="staff-order-column">
    <section className="staff-payments-amount"><small>{p.status==="Succeeded"?"Amount received":"Amount requested"}</small><b>{vnd(p.amount_vnd)}</b><span>{p.status==="Succeeded"?`Simulated payment · ${when(p.settled_at)}`:p.status==="Pending"?"Not received yet — pending attempts are not revenue":`No money moved · ${when(p.settled_at)}`}</span><i>Immutable amount</i></section>
    <section className="staff-order-card"><dl className="staff-order-facts">
     <div><dt>Purpose</dt><dd><span className={`staff-payments-purpose is-${p.purpose.toLowerCase()}`}>{p.purpose}</span></dd></div><div><dt>Order</dt><dd><a href={`/admin/orders/${o.order_id}`}>{o.order_number}</a> · {o.status}</dd></div>
     <div><dt>Transaction ID</dt><dd>{p.payment_attempt_id}</dd></div><div><dt>Provider reference</dt><dd>{p.provider_reference}</dd></div><div><dt>Created</dt><dd>{when(p.created_at)}</dd></div>
     <div><dt>Settled</dt><dd>{p.settled_at?`${when(p.settled_at)} · ${p.reconciled_at?`manually reconciled by ${p.reconciled_by??"Sales Admin"}`:"simulated checkout result"}`:"—"}</dd></div>
     {p.reconciliation_note&&<div><dt>Reconciliation note</dt><dd>{p.reconciliation_note}</dd></div>}</dl></section>
    <section className="staff-order-card"><h2>Timeline</h2><ol className="staff-order-activity">{data.events.map((e,i)=><li key={i}><b>{label(e.event_type)}</b><time>{when(e.created_at)}</time>{typeof e.details.failure_reason==="string"&&<small>{e.details.failure_reason}</small>}{typeof e.details.note==="string"&&<small>{e.details.note}</small>}</li>)}{!data.events.length&&<li>No events yet.</li>}</ol></section>
   </div>
   <aside className="staff-order-column">
    {data.can_reconcile&&<section className="staff-order-card"><h2>Manual reconciliation</h2><p className="staff-order-muted">Record the verified provider result for this pending attempt. It settles through the same rules as checkout; a successful deposit confirms the order.</p>
     <label>Verified result<select value={outcome} onChange={e=>setOutcome(e.target.value)}><option>Succeeded</option><option>Failed</option></select></label>
     <label>How it was verified<textarea rows={3} maxLength={500} value={note} onChange={e=>setNote(e.target.value)} placeholder="e.g. Provider query on 11/11 shows paid"/></label>
     <button className="staff-planning-primary" disabled={busy||!note.trim()} onClick={()=>post(`/api/admin/payments/${id}`,{action:"reconcile",outcome,note},`Record this ${p.purpose} as ${outcome}? This cannot be changed later.`)}>Record verified result</button></section>}
    <section className="staff-order-card"><h2>Refund</h2><p className="staff-order-muted">Refunds return the captured amount, less any cancellation fee kept from the deposit.</p>
     {latest?<div className="staff-payments-refund"><div><small>Refund amount</small><b>{vnd(latest.amount_vnd)}</b></div>{pill(latest.status)}</div>:<p>None</p>}
     {latest?.status==="Failed"&&<p className="staff-order-alert" role="status"><b>Last attempt failed</b> at {when(latest.settled_at)}{latest.failure_reason?` (${latest.failure_reason})`:""}. No money moved.</p>}
     {data.can_request_refund&&<button className="staff-planning-primary" disabled={busy} onClick={()=>orderAct({action:"request-refunds"},"Request a refund of the captured amount?")}>{latest?.status==="Failed"?"Retry full refund":"Request full refund"}</button>}
     {latest?.status==="Pending"&&<div className="staff-payments-settle"><p className="staff-order-muted">Pending until the provider result is recorded.</p><label>Failure reason (if failed)<input maxLength={500} value={failure} onChange={e=>setFailure(e.target.value)}/></label>
      <div><button className="staff-planning-primary" disabled={busy} onClick={()=>orderAct({action:"settle-refund",refund_id:latest.refund_id,outcome:"Succeeded"})}>Record refund succeeded</button><button className="staff-order-outline" disabled={busy||!failure.trim()} onClick={()=>orderAct({action:"settle-refund",refund_id:latest.refund_id,outcome:"Failed",failure_reason:failure})}>Record refund failed</button></div></div>}
    </section>
    <section className="staff-order-card"><h2>Reconciliation</h2><dl className="staff-order-money"><div><dt>Received</dt><dd>{vnd(s.received_vnd)}</dd></div><div><dt>Refunded</dt><dd>{vnd(s.refunded_vnd)}</dd></div><div className="is-total"><dt>Outstanding refund</dt><dd className={s.outstanding_refund_vnd?"staff-payments-owed":""}>{vnd(s.outstanding_refund_vnd)}</dd></div></dl>
     {o.status==="Cancelled"&&<p className="staff-planning-note">Cancellation keeps the order Cancelled. A later payment cannot reactivate it.</p>}</section>
   </aside>
  </div>
 </>;
}
