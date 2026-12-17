"use client";
import { StatusBadge } from "../../../staff-status-badge";
import { MoneySummary } from "@weavelink/auth/order-parts";
import {useEffect,useState,type ReactNode} from "react";
import {autoConfirmAt,balanceOverdue} from "../../../../../../../packages/domain/orders/model";

type Data={order:Record<string,any>;templates?:{template_id:string;name:string;active_version:number}[];events:{event_type:string;details:Record<string,unknown>;created_at:string}[];contracts:{contract_id:string;version:number;content?:string;pdf_storage_key?:string|null;status:string;content_sha256:string;signed_at?:string|null}[];payments:{payment_attempt_id:string;purpose:string;amount_vnd:number;status:string;created_at?:string}[];refunds:{refund_id:string;payment_attempt_id:string;amount_vnd:number;status:string;requested_at:string;failure_reason:string|null}[];readiness:null|{readiness_day_1:string;last_waiting_date:string;production_window_first_date:string;earliest_completion_date:string;production_due_date:string};can_operate:boolean};
const cancellable=["AwaitingDigitalApproval","DigitalDesignApproved","SampleInPreparation","SampleShipped","PendingContract","AwaitingDeposit","Confirmed"];
// S37 stepper includes SampleInPreparation, which the mockup omits (screen spec deviation).
const steps:[string,string][]=[["AwaitingDigitalApproval","Digital approval"],["DigitalDesignApproved","Design approved"],["SampleInPreparation","Sample preparing"],["SampleShipped","Sample shipped"],["PendingContract","Sample approved"],["AwaitingDeposit","Contract signed"],["Confirmed","Deposit verified"],["InProduction","In production"],["Shipped","Shipped"],["DeliveredAwaitingBalance","Delivered, awaiting balance"],["Completed","Completed"]];
const vnd=(n:unknown)=>`${Number(n??0).toLocaleString("vi-VN")} ₫`;
const when=(t:unknown)=>t?new Date(String(t)).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
// Estimated delivery is a date column; show it as the Asia/Ho_Chi_Minh calendar date, never the raw UTC timestamp.
const day=(t:unknown)=>new Date(String(t)).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
const range=(from:unknown,to:unknown)=>`${day(from)} – ${day(to??from)}`;
const label=(type:string)=>type.replace(/([a-z])([A-Z])/g,"$1 $2");
// Activity shows the business-relevant evidence of each event instead of its raw JSON.
const detail=(d:Record<string,unknown>)=>["reason","carrier","tracking_number","evidence","failure_reason","purpose","amount_vnd","version"].filter(k=>d[k]!==undefined&&d[k]!==null&&d[k]!=="").map(k=>k==="amount_vnd"?vnd(d[k]):k==="version"?`v${d[k]}`:String(d[k])).join(" · ");

// Presentation-only grouping of the S37 steps into phases; the lifecycle itself is unchanged. Each label is its own text node so the VI dictionary can translate it.
const phases:[string,number[]][]=[
 ["Design approval",[0,1]],["Sample review",[2,3]],["Contract & deposit",[4,5]],
 ["Production",[6,7]],["Delivery & balance",[8,9,10]],
];

function OrderProgress({current,stopped,completed}:{current:number;stopped:boolean;completed:boolean}){
 return <ol className="pipeline-order-progress" aria-label="Order progress">
  {phases.map(([name,steps],n)=>{
   const active=!stopped&&!completed&&steps.includes(current);
   const done=completed||steps.every(i=>i<current);
   return <li key={name} aria-current={active?"step":undefined} data-done={done}><i aria-hidden="true">{done?"✓":n+1}</i><span>{name}</span></li>;
  })}
 </ol>;
}

export function PipelineOrderDetail({id,salesView=false,render}:{id:string;salesView?:boolean;render:(top:ReactNode,details:ReactNode,badge?:ReactNode)=>ReactNode}){
 const [data,setData]=useState<Data|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0),[form,setForm]=useState<Record<string,string>>({}),[cancelOpen,setCancelOpen]=useState(false);
 useEffect(()=>{fetch(`/api/admin/orders/${id}${salesView?"?scope=sales":""}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(`${b.error?.code??r.status}: ${b.error?.message??"Could not load order."}`);setData(b);}).catch(e=>setError(e.message));},[id,refresh,salesView]);
 async function act(action:string,extra:Record<string,unknown>={}){if(!data?.can_operate||salesView)return;setBusy(true);setError("");try{const r=await fetch(`/api/admin/orders/${id}/actions`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action,expected_version:data.order.version,...form,...extra})}),b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message}`);setForm({});setCancelOpen(false);setRefresh(x=>x+1);window.dispatchEvent(new Event("pipeline:refresh"));window.dispatchEvent(new Event("lead:refresh"));}catch(e){setError(e instanceof Error?e.message:"Action failed.");}finally{setBusy(false);}}
 const field=(text:string,key:string,required=false,type="text")=><label><span>{text}{required&&<i aria-hidden="true"> *</i>}</span><input type={type} required={required} value={form[key]??""} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>;
 if(!data)return render(<p role={error?"alert":"status"}>{error||"Loading order…"}</p>,null);
 const o=data.order,latest=data.contracts[0],total=Number(o.contract_total_vnd??o.total_vnd),percent=Number(o.deposit_percent??50),deposit=Math.floor(total*percent/100),balance=o.balance_due_vnd===null?total-deposit:Number(o.balance_due_vnd);
 const current=steps.findIndex(([s])=>s===(o.status==="Cancelled"?o.cancelled_from_status:o.status)),sizes=Object.entries(o.size_quantities as Record<string,number>),qty=sizes.reduce((n,[,q])=>n+Number(q),0);
 const depositAttempt=data.payments.filter(p=>p.purpose==="DEPOSIT").at(-1),balanceAttempt=data.payments.filter(p=>p.purpose==="BALANCE").at(-1);
 const refundRetry=o.status==="Cancelled"&&data.payments.some(p=>p.status==="Succeeded"&&!data.refunds.some(r=>r.payment_attempt_id===p.payment_attempt_id&&r.status!=="Failed"));
 const shipFields=<>{field("Carrier","carrier",true)}{field("Tracking number","tracking_number",true)}{field("Estimated delivery from","estimated_delivery_from",false,"date")}{field("Estimated delivery to","estimated_delivery_to",false,"date")}</>;
 // Only the next fulfillment step for the current state is offered (MFG-07 FR-006).
 const step:{from:string;to?:string;body:ReactNode}|null=(()=>{switch(o.status){
  case "DigitalDesignApproved":return {from:o.status,to:"SampleInPreparation",body:<button disabled={busy} onClick={()=>act("begin-sample")}>Begin sample</button>};
  case "SampleInPreparation":return {from:o.status,to:"SampleShipped",body:<>{shipFields}<button disabled={busy||!form.carrier?.trim()||!form.tracking_number?.trim()} onClick={()=>act("dispatch-sample")}>Dispatch sample</button></>};
  case "PendingContract":return {from:o.status,body:<><p className="staff-order-muted">{latest?.status==="Ready"?"A contract is already waiting for the Customer. Replacing it voids the unsigned version.":o.sample_choice==="Skipped"?"No physical sample for this small order. Generate the contract for the Customer to sign.":"The current physical sample is approved. Generate the contract for the Customer to sign."}</p>{(()=>{// Individual (B2C) orders default to the individual terms template; other buyers to the standard one.
const ts=data?.templates??[],individual=(x:{name:string})=>/cá nhân/i.test(x.name),t=ts.find(x=>x.template_id===form.template_id)??ts.find(x=>individual(x)===(o.buyer_type==="Individual"))??ts[0];return <>{ts.length?<label>Contract template<select value={t?.template_id} onChange={e=>setForm(f=>({...f,template_id:e.target.value}))}>{ts.map(x=><option key={x.template_id} value={x.template_id}>{x.name} · v{x.active_version}</option>)}</select></label>:<p className="staff-order-alert" role="alert">No active contract template. Publish one in <a href="/admin/contracts">Contracts</a> before generating.</p>}
   <button disabled={busy||!t} onClick={()=>{if(t&&(latest?.status!=="Ready"||window.confirm("Replace the unsigned contract? The Customer will sign the new version.")))act("generate-contract",{template_id:t.template_id,template_version:t.active_version});}}>{latest?.status==="Ready"?"Replace unsigned contract":"Generate contract"}</button></>;})()}</>};
  // S37 production-console consistency: flexible or run-assigned orders start from S46, never independently here.
  case "Confirmed":return o.merge_opt_in?{from:o.status,body:<p className="staff-order-muted">Flexible order: approve a shared or individual plan and start it from <a href="/admin/production-planning">Production planning</a>.</p>}:{from:o.status,to:"InProduction",body:<><p className="staff-order-muted">If this order joins a production run, start the locked run from <a href="/admin/production-planning">Production planning</a>.</p><button disabled={busy} onClick={()=>act("start-production")}>Start production</button></>};
  case "InProduction":return {from:o.status,to:"Shipped",body:<>{shipFields}<button disabled={busy||!form.carrier?.trim()||!form.tracking_number?.trim()} onClick={()=>act("ship-order")}>Mark as shipped</button></>};
  case "Shipped":return o.delivery_evidence?{from:o.status,to:"DeliveredAwaitingBalance",body:<><p className="staff-order-muted">Verified delivery evidence: {o.delivery_evidence}</p><button disabled={busy} onClick={()=>act("confirm-receipt")}>Confirm receipt on Customer’s behalf</button></>}:{from:o.status,body:<>{field("Verified delivery evidence reference","evidence",true)}<button disabled={busy||!form.evidence?.trim()} onClick={()=>act("record-delivery-evidence")}>Record delivery evidence</button></>};
  default:return null;}})();

 // With nothing for staff to do, the state is one short line by the status and the shipment facts move to the Order tab.
 const actionable=!salesView&&data.can_operate&&!!step;
 const idle=salesView||!data.can_operate?"Read-only: Sales Admin performs fulfillment updates.":["AwaitingDigitalApproval","SampleShipped","PendingContract","AwaitingDeposit","DeliveredAwaitingBalance"].includes(o.status)?null:"No staff action at this step.";
 const shipment=(o.sample_dispatched_at||o.shipped_at)?<dl className="staff-order-facts">{o.sample_dispatched_at&&<div><dt>Sample shipment</dt><dd>{o.sample_carrier} · {o.sample_tracking} · {when(o.sample_dispatched_at)}{o.sample_estimated_delivery_from&&<small>Estimated by Dony: {range(o.sample_estimated_delivery_from,o.sample_estimated_delivery_to)}</small>}</dd></div>}{o.shipped_at&&<div><dt>Goods shipment</dt><dd>{o.carrier} · {o.tracking_number} · {when(o.shipped_at)}{o.estimated_delivery_from&&<small>Estimated by Dony: {range(o.estimated_delivery_from,o.estimated_delivery_to)}</small>}</dd></div>}{o.delivery_evidence&&<div><dt>Delivery evidence</dt><dd>{o.delivery_evidence}<small>Verified {when(o.delivery_evidence_verified_at)}</small></dd></div>}{o.delivery_evidence_verified_at&&o.status==="Shipped"&&!o.received_at&&<div><dt>Auto-confirms receipt</dt><dd>{when(autoConfirmAt(String(o.delivery_evidence_verified_at)))}</dd></div>}{o.received_at&&<div><dt>Received</dt><dd>{when(o.received_at)}</dd></div>}</dl>:null;
 const cancel=<>
  {!salesView&&data.can_operate&&o.status!=="Cancelled"&&<div className="case-cancel">{cancellable.includes(o.status)?<button className="staff-order-outline" aria-expanded={cancelOpen} onClick={()=>setCancelOpen(x=>!x)}>Cancel order</button>:<button className="staff-order-outline" disabled>Cancel order · not available</button>}</div>}
  {cancelOpen&&cancellable.includes(o.status)&&<section className="staff-order-card staff-order-cancel" aria-label="Cancel order"><h2>Cancel this order?</h2><p className="staff-order-muted">{data.payments.some(p=>p.status==="Succeeded")?"Captured payments will be refunded in full (simulated) without a cancellation fee.":"No payment has been captured; no refund is needed."}</p>{field("Cancellation reason","reason",true)}<div className="staff-order-buttons"><button className="staff-order-danger" disabled={busy||!form.reason?.trim()} onClick={()=>act("cancel-order")}>Confirm cancellation</button><button className="staff-order-outline" onClick={()=>setCancelOpen(false)}>Keep order</button></div></section>}
 </>;
 const top=<>
  {!actionable&&idle&&<p className="case-order-meta"><span className="case-waiting">{idle}</span></p>}
  {error&&<p role="alert" className="staff-order-alert">{error}</p>}
  {o.declared_buyer_type&&o.declared_buyer_type!==o.buyer_type&&<div className="staff-order-warning" role="alert"><span aria-hidden="true">!</span><div><strong>Buyer type changed — confirm with the customer</strong><p>{o.declared_buyer_type==="Individual"?"The design request said Individual, but this order is placed as a Company. Check with the customer before preparing the contract.":"The design request said Company, but this order is placed as an Individual. Check with the customer before preparing the contract."}</p></div></div>}
  {o.status==="Cancelled"&&<p className="staff-order-banner" role="status">Cancelled {when(o.cancelled_at)} from {o.cancelled_from_status??"—"} · Reason: {o.cancellation_reason??"Not recorded"}</p>}
  <OrderProgress current={current} stopped={o.status==="Cancelled"} completed={o.status==="Completed"}/>
    {actionable&&step&&<section className="staff-order-card case-next"><h4>Next step</h4>
     <p className="staff-order-muted">Only the next step is allowed. Shipping requires carrier and tracking number.</p><p className="staff-order-transition"><StatusBadge status={step.from}/>{step.to&&<> → <StatusBadge status={step.to}/></>}</p><div className="staff-order-form">{step.body}</div>
     {shipment}
    </section>}
 </>;
 const details=<div className="pipeline-order-sections">
    {!actionable&&shipment&&<section className="staff-order-card"><h4>Shipment</h4>{shipment}</section>}
    <details className="staff-order-card"><summary>Order items</summary><p className="staff-order-muted">Price, design and address are snapshots and can’t be edited.</p>
     <div className="staff-order-item"><div><strong>{o.product_name_snapshot}</strong> <code>{o.sku_snapshot}</code><p className="staff-order-muted">design {o.design_version_id}</p><p className="staff-order-sizes">{sizes.map(([s,q])=><span key={s}>{s} {q}</span>)}</p></div><b>{vnd(o.merchandise_subtotal_vnd)}</b></div>
     <MoneySummary className="staff-order-money" totalLabel="Total" total={vnd(total)} rows={[[`Subtotal (merchandise, ${qty} pcs)`,vnd(o.merchandise_subtotal_vnd)],["Design fee",vnd(o.design_fee_vnd)],[o.merge_opt_in?"Flexible discount":"Discount",o.merge_opt_in?`− ${vnd(o.merge_discount_vnd)}`:vnd(0)],["Shipping",vnd(o.shipping_vnd)],["Tax (demo)",vnd(o.tax_vnd)]]}/></details>
    <details className="staff-order-card"><summary>Delivery details</summary><strong>{o.buyer_legal_name}</strong><dl className="staff-order-facts"><div><dt>Buyer type</dt><dd>{o.buyer_type}{o.buyer_tax_id?` · tax ID ${o.buyer_tax_id}`:""}{o.buyer_type==="Individual"&&Object.values(o.size_quantities??{}).reduce((n:number,q)=>n+Number(q),0)>99&&<> <span className="pipeline-badge" title="Large individual order: confirm the buyer with the Customer.">Individual over 99 pcs — confirm buyer</span></>}</dd></div><div><dt>Recipient</dt><dd>{o.recipient_name} · {o.phone}</dd></div><div><dt>Ship to</dt><dd>{o.address_line}, {o.ward}, {o.province}</dd></div><div><dt>Production plan</dt><dd>{o.merge_opt_in?`Flexible · ${o.merge_policy_version}`:"Standard · 7 calendar days from verified deposit"}{o.merge_opt_in&&(data.readiness?<small>Day 1 {day(data.readiness.readiness_day_1)} · wait ends {day(data.readiness.last_waiting_date)} · max due {day(data.readiness.production_due_date)}</small>:<small>Dates set at verified deposit</small>)}</dd></div></dl></details>
    <details className="staff-order-card"><summary>Contract {latest&&<StatusBadge status={latest.status}/>}</summary>{latest?<><strong>Demo contract v{latest.version}</strong><p className="staff-order-muted">{latest.signed_at?`Signed ${when(latest.signed_at)}`:"Not signed"} · SHA-256 {latest.content_sha256}</p>{latest.pdf_storage_key&&<a className="staff-order-outline" href={`/api/admin/orders/${id}/contracts/${latest.contract_id}/pdf`}>Open contract PDF</a>}{data.contracts.length>1&&<details><summary>Earlier versions</summary>{data.contracts.slice(1).map(c=><p key={c.contract_id} className="staff-order-muted">v{c.version} · {c.status}{c.pdf_storage_key&&<> · <a href={`/api/admin/orders/${id}/contracts/${c.contract_id}/pdf`}>PDF</a></>}</p>)}</details>}</>:<p className="staff-order-muted">No contract yet. It can be generated after the physical sample is approved.</p>}</details>
    <details className="staff-order-card"><summary>Payment</summary>
     {!salesView&&data.can_operate&&<p><a href={"/admin/payments?q="+encodeURIComponent(o.order_number)}>Payment transactions</a></p>}
     <div className="staff-order-ledger"><div><span>Deposit (simulated)</span>{depositAttempt&&<StatusBadge status={depositAttempt.status}/>}<b>{vnd(deposit)}</b></div><div><span>Balance (simulated)</span><StatusBadge status={balanceAttempt?.status??(balanceOverdue(o)?"Overdue":o.status==="DeliveredAwaitingBalance"?"Due":o.status==="Completed"?"Settled":"Locked")}/><b>{vnd(balance)}</b></div><p className="staff-order-muted">{balanceOverdue(o)?`Overdue since ${when(o.balance_due_at)}. No late fee, cancellation or completion; the Customer and Sales Admin were notified.`:o.balance_due_at?`Balance due by ${when(o.balance_due_at)}.`:"Due 7 calendar days from receipt or automatic receipt confirmation."}</p></div>
     {data.refunds.length>0&&<><h3>Refunds (simulated, no bank contacted)</h3>{data.refunds.map(r=><div key={r.refund_id} className="staff-order-refund"><div className="staff-order-ledger"><div><span>Refund · requested {when(r.requested_at)}{r.failure_reason&&<small>{r.failure_reason}</small>}</span><StatusBadge status={r.status}/><b>{vnd(r.amount_vnd)}</b></div></div>{!salesView&&data.can_operate&&r.status==="Pending"&&<div className="staff-order-form"><button disabled={busy} onClick={()=>act("settle-refund",{refund_id:r.refund_id,outcome:"Succeeded"})}>Record refund success</button>{field("Failure reason","failure_reason")}<button className="staff-order-outline" disabled={busy||!form.failure_reason?.trim()} onClick={()=>act("settle-refund",{refund_id:r.refund_id,outcome:"Failed"})}>Record refund failure</button></div>}</div>)}{!salesView&&data.can_operate&&refundRetry&&<button disabled={busy} onClick={()=>act("request-refunds")}>Retry failed refund</button>}</>}
    </details>
    <details className="staff-order-card"><summary>Order activity</summary><ol className="staff-order-activity">{data.events.map((e,i)=><li key={i}><b>{label(e.event_type)}</b><time>{when(e.created_at)}</time>{detail(e.details)&&<small>{detail(e.details)}</small>}</li>)}</ol></details>
    {cancel}
  </div>;
 return render(top,details,<StatusBadge status={String(o.status)}/>);
}
