"use client";
import {CustomerCancelled} from "../../../customer-cancelled";
import {confirmDialog} from "../../../../../../../packages/auth/src/confirm-dialog";
import { StatusBadge } from "../../../staff-status-badge";
import { DesignFiles, DesignSpec, MoneySummary,CustomerChanges} from "@weavelink/auth/order-parts";
import {useEffect,useState,type ReactNode} from "react";
import {signInAfterExpiry} from "../../pipeline/pipeline";
import {Properties,type OrderSlots,goTab} from "../../pipeline/case-parts";
import {autoConfirmAt,balanceOverdue,sizeEntries} from "../../../../../../../packages/domain/orders/model";

type Data={order:Record<string,any>;templates?:{template_id:string;name:string;active_version:number;language:"vi"|"en"}[];events:{event_type:string;details:Record<string,unknown>;created_at:string}[];contracts:{contract_id:string;version:number;content?:string;pdf_storage_key?:string|null;status:string;content_sha256:string;signed_at?:string|null}[];payments:{payment_attempt_id:string;purpose:string;amount_vnd:number;status:string;created_at?:string}[];refunds:{refund_id:string;payment_attempt_id:string;amount_vnd:number;status:string;requested_at:string;failure_reason:string|null}[];readiness:null|{readiness_day_1:string;last_waiting_date:string;production_window_first_date:string;earliest_completion_date:string;production_due_date:string};can_operate:boolean;cancellation_request?:null|{request_id:string;status:string;reason:string;fee_vnd:number|null;retained_from_deposit_vnd:number|null;decision_note:string|null;pay_due_at:string|null;created_at:string};cancellation_fee_vnd?:number};
const cancellable=["AwaitingDigitalApproval","DigitalDesignApproved","SampleInPreparation","SampleShipped","PendingContract","AwaitingDeposit","Confirmed"];
const vnd=(n:unknown)=>`${Number(n??0).toLocaleString("vi-VN")} ₫`;
const when=(t:unknown)=>t?new Date(String(t)).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
// Estimated delivery is a date column; show it as the Asia/Ho_Chi_Minh calendar date, never the raw UTC timestamp.
const day=(t:unknown)=>new Date(String(t)).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
const range=(from:unknown,to:unknown)=>`${day(from)} – ${day(to??from)}`;
const label=(type:string)=>type.replace(/([a-z])([A-Z])/g,"$1 $2");
// Activity shows the business-relevant evidence of each event instead of its raw JSON.
const detail=(d:Record<string,unknown>)=>["reason","carrier","tracking_number","evidence","failure_reason","purpose","amount_vnd","version"].filter(k=>d[k]!==undefined&&d[k]!==null&&d[k]!=="").map(k=>k==="amount_vnd"?vnd(d[k]):k==="version"?`v${d[k]}`:String(d[k])).join(" · ");

export function PipelineOrderDetail({id,salesView=false,render}:{id:string;salesView?:boolean;render:(order:OrderSlots,badge?:ReactNode)=>ReactNode}){
 const [data,setData]=useState<Data|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0),[form,setForm]=useState<Record<string,string>>({}),[cancelOpen,setCancelOpen]=useState(false);
 useEffect(()=>{const f=()=>setRefresh(x=>x+1);window.addEventListener("lead:refresh",f);return()=>window.removeEventListener("lead:refresh",f);},[]);
 // Once the order is shown, a failed background refresh keeps it on screen; the next one tries again.
 useEffect(()=>{const c=new AbortController(),first=!data;fetch(`/api/admin/orders/${id}${salesView?"?scope=sales":""}`,{cache:"no-store",signal:c.signal}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(`${b.error?.code??r.status}: ${b.error?.message??"Could not load order."}`);setData(b);if(first)setError("");}).catch(e=>{if(first&&!c.signal.aborted)setError(e.message);});return()=>c.abort();},[id,refresh,salesView]);
 async function act(action:string,extra:Record<string,unknown>={}){if(!data?.can_operate||salesView)return;setBusy(true);setError("");try{const r=await fetch(`/api/admin/orders/${id}/actions`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action,expected_version:data.order.version,...form,...extra})});if(r.status===401){signInAfterExpiry(true);return;}const b=await r.json();if(!r.ok){if(r.status===409)window.dispatchEvent(new Event("lead:refresh"));throw Error(`${b.error.code}: ${b.error.message}`);}setForm({});setCancelOpen(false);window.dispatchEvent(new Event("lead:refresh"));}catch(e){setError(e instanceof Error?e.message:"Action failed.");}finally{setBusy(false);}}
 // Reuses the design workspace upload, which checks and registers a Dony-owned image.
 async function attachDrawing(f:File,oldLogo?:string){setBusy(true);setError("");try{const send=async(body:unknown)=>{const r=await fetch("/api/consultant/design-workspace/uploads",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Upload failed.");return b;};const u=await send({action:"start",files:[{mime:f.type,size:f.size}]});if(!(await fetch(u.url,{method:"PUT",headers:{"Content-Type":f.type,"x-upsert":"false"},body:f})).ok)throw Error("Upload failed.");const registered=await send({action:"finish",ticket:u.ticket});await act(oldLogo?"replace-logo":"attach-drawing",{asset_id:registered.asset_id,...(oldLogo?{old_asset_id:oldLogo}:{})});}catch(e){setError(e instanceof Error?e.message:"Upload failed.");setBusy(false);}}
 const field=(text:string,key:string,required=false,type="text")=><label><span>{text}{required&&<i aria-hidden="true"> *</i>}</span><input type={type} required={required} value={form[key]??""} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>;
 if(!data)return render({status:"",action:<p role={error?"alert":"status"}>{error||"Loading order…"}</p>});
 const o=data.order,latest=data.contracts[0],total=Number(o.contract_total_vnd??o.total_vnd),percent=Number(o.deposit_percent??50),deposit=Math.floor(total*percent/100),balance=o.balance_due_vnd===null?total-deposit:Number(o.balance_due_vnd);
 const file=(asset:string|null)=>asset?{id:asset,url:`/api/admin/orders/${id}/images/${asset}${salesView?"?scope=sales":""}`}:null;
 const sizes=sizeEntries(o.size_quantities),qty=sizes.reduce((n,[,q])=>n+Number(q),0);
 const depositAttempt=data.payments.filter(p=>p.purpose==="DEPOSIT").at(-1),balanceAttempt=data.payments.filter(p=>p.purpose==="BALANCE").at(-1);
 const refundRetry=o.status==="Cancelled"&&data.payments.some(p=>p.status==="Succeeded"&&p.purpose!=="SERVICE_FEE"&&!data.refunds.some(r=>r.payment_attempt_id===p.payment_attempt_id&&r.status!=="Failed"));
 const shipFields=<>{field("Carrier","carrier",true)}{field("Tracking number","tracking_number",true)}{field("Estimated delivery from","estimated_delivery_from",false,"date")}{field("Estimated delivery to","estimated_delivery_to",false,"date")}</>;
 // Only the next fulfillment step for the current state is offered (MFG-07 FR-006).
 const step:{from:string;to?:string;body:ReactNode}|null=(()=>{switch(o.status){
  case "DigitalDesignApproved":return {from:o.status,to:"SampleInPreparation",body:<button disabled={busy} onClick={()=>act("begin-sample")}>Begin sample</button>};
  case "SampleInPreparation":return {from:o.status,to:"SampleShipped",body:<>{shipFields}<button disabled={busy||!form.carrier?.trim()||!form.tracking_number?.trim()} onClick={()=>act("dispatch-sample")}>Dispatch sample</button></>};
  case "SampleShipped":return {from:o.status,body:o.sample_delivered_at?<><p className="staff-order-muted">Delivery recorded {new Date(o.sample_delivered_at).toLocaleString("vi-VN")}. The customer must answer by {new Date(o.sample_response_due_at).toLocaleString("vi-VN")}. After that the system only warns; you decide whether to wait or cancel.</p><label><span>What must change in the new sample</span><textarea rows={3} maxLength={1000} value={form.remake_reason??""} onChange={e=>setForm({...form,remake_reason:e.target.value})}/></label><button className="order-secondary" disabled={busy||(form.remake_reason??"").trim().length<10} onClick={async()=>{if(await confirmDialog("Make a new sample? The order goes back to sample preparation. No extra fee is added."))act("remake-sample",{reason:form.remake_reason});}}>Make a new sample</button>{new Date(o.sample_response_due_at).getTime()<=Date.now()&&<button className="order-secondary" disabled={busy} onClick={()=>act("cancel-order",{reason:"Customer did not answer the delivered sample within 1 working day",charge_service_fee:true})}>Cancel: customer did not respond (charge service fee)</button>}</>:<><p className="staff-order-muted">When the courier confirms the sample reached the customer, record it: the customer then has 1 working day to approve it or contact Dony.</p><button disabled={busy} onClick={()=>act("record-sample-delivered")}>Record sample delivered</button></>};
  case "PendingContract":return {from:o.status,body:<><p className="staff-order-muted">{latest?.status==="Ready"?"A contract is already waiting for the Customer. Replacing it voids the unsigned version.":o.sample_choice==="Skipped"?"No physical sample for this small order. Generate the contract for the Customer to sign.":"The current physical sample is approved. Generate the contract for the Customer to sign."}</p>{(()=>{// Individual (B2C) orders default to the individual terms template; other buyers to the standard one.
// The contract language is chosen first; the template list then shows only templates in that language (owner request 2026-12-17).
const lang=form.contract_language==="en"?"en":"vi",ts=(data?.templates??[]).filter(x=>(x.language??"vi")===lang),individual=(x:{name:string})=>/cá nhân|individual/i.test(x.name),t=ts.find(x=>x.template_id===form.template_id)??ts.find(x=>individual(x)===(o.buyer_type==="Individual"))??ts[0];return <><label>Contract language<select value={lang} onChange={e=>setForm(f=>({...f,contract_language:e.target.value,template_id:""}))}><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label>{ts.length?<label>Contract template<select value={t?.template_id} onChange={e=>setForm(f=>({...f,template_id:e.target.value}))}>{ts.map(x=><option key={x.template_id} value={x.template_id}>{x.name} · v{x.active_version}</option>)}</select></label>:<p className="staff-order-alert" role="alert">No active contract template in this language. <a href="/admin/contracts">Publish one in Contracts before generating.</a></p>}
   <button disabled={busy||!t} onClick={async ()=>{if(t&&(latest?.status!=="Ready"||await confirmDialog("Replace the unsigned contract? The Customer will sign the new version.")))act("generate-contract",{template_id:t.template_id,template_version:t.active_version});}}>{latest?.status==="Ready"?"Replace unsigned contract":"Generate contract"}</button></>;})()}</>};
  // S37 production-console consistency: flexible or run-assigned orders start from S46, never independently here.
  case "Confirmed":return o.merge_opt_in?{from:o.status,body:<p className="staff-order-muted">Flexible order: approve a shared or individual plan and start it from <a href="/admin/production-planning">Production planning</a>.</p>}:{from:o.status,to:"InProduction",body:<><p className="staff-order-muted">If this order joins a production run, start the locked run from <a href="/admin/production-planning">Production planning</a>.</p><button disabled={busy} onClick={()=>act("start-production")}>Start production</button></>};
  case "InProduction":return {from:o.status,to:"Shipped",body:<>{shipFields}<button disabled={busy||!form.carrier?.trim()||!form.tracking_number?.trim()} onClick={()=>act("ship-order")}>Mark as shipped</button></>};
  case "Shipped":return o.delivery_evidence?{from:o.status,to:"DeliveredAwaitingBalance",body:<><p className="staff-order-muted">Verified delivery evidence: {o.delivery_evidence}</p><button disabled={busy} onClick={()=>act("confirm-receipt")}>Confirm receipt on Customer’s behalf</button></>}:{from:o.status,body:<>{field("Verified delivery evidence reference","evidence",true)}<button disabled={busy||!form.evidence?.trim()} onClick={()=>act("record-delivery-evidence")}>Record delivery evidence</button></>};
  default:return null;}})();

 const actionable=!salesView&&data.can_operate&&!!step;

 // The order hands its facts and sections to the case page, which lays every case out the same way.
 const none=(text:string)=><p className="cd-empty">{text}</p>;
 const block=(title:string,body:ReactNode)=><section className="cd-block"><h3>{title}</h3>{body}</section>;
 const facts=(rows:[string,ReactNode][])=><Properties rows={rows}/>;

 const shipment=(o.sample_dispatched_at||o.shipped_at)?facts([
  ...(o.sample_dispatched_at?[["Sample shipment",<>{o.sample_carrier} · {o.sample_tracking} · {when(o.sample_dispatched_at)}{o.sample_estimated_delivery_from&&<small>Estimated by Dony: {range(o.sample_estimated_delivery_from,o.sample_estimated_delivery_to)}</small>}</>]] as [string,ReactNode][]:[]),
  ...(o.shipped_at?[["Goods shipment",<>{o.carrier} · {o.tracking_number} · {when(o.shipped_at)}{o.estimated_delivery_from&&<small>Estimated by Dony: {range(o.estimated_delivery_from,o.estimated_delivery_to)}</small>}</>]] as [string,ReactNode][]:[]),
  ...(o.delivery_evidence?[["Delivery evidence",<>{o.delivery_evidence}<small>Verified {when(o.delivery_evidence_verified_at)}</small></>]] as [string,ReactNode][]:[]),
  ...(o.delivery_evidence_verified_at&&o.status==="Shipped"&&!o.received_at?[["Auto-confirms receipt",when(autoConfirmAt(String(o.delivery_evidence_verified_at)))]] as [string,ReactNode][]:[]),
  ...(o.received_at?[["Received",when(o.received_at)]] as [string,ReactNode][]:[]),
 ]):null;

 const pendingCancel=data.cancellation_request&&["Pending","Approved"].includes(data.cancellation_request.status)&&o.status!=="Cancelled";
 const canCancel=!salesView&&data.can_operate&&o.status!=="Cancelled"&&cancellable.includes(o.status);
 const alert=<>
  <CustomerCancelled orderId={o.order_id} canConfirm={!salesView&&!!data.can_operate}/>
  {(salesView||!data.can_operate)&&<p className="cd-empty">Read-only: Sales Admin performs fulfillment updates.</p>}
  {o.declared_buyer_type&&o.declared_buyer_type!==o.buyer_type&&<div className="staff-order-warning" role="alert"><span aria-hidden="true">!</span><div><strong>Buyer type changed — confirm with the customer</strong><p>{o.declared_buyer_type==="Individual"?"The design request said Individual, but this order is placed as a Company. Check with the customer before preparing the contract.":"The design request said Company, but this order is placed as an Individual. Check with the customer before preparing the contract."}</p></div></div>}
  {o.status==="Cancelled"&&<p className="staff-order-banner" role="status">Cancelled {when(o.cancelled_at)} from {o.cancelled_from_status??"—"} · Reason: {o.cancellation_reason??"Not recorded"}</p>}
 </>;
 const action=<>
  {error&&<p role="alert" className="staff-order-alert">{error}</p>}
  {pendingCancel&&data.cancellation_request&&<section className="cd-action is-warning" aria-label="Cancellation request"><h3>Cancellation request · {data.cancellation_request.status}</h3>
   <p>Customer reason: {data.cancellation_request.reason}</p>
   <p>Fees to charge (design + sample, delivery excluded): {Number(data.cancellation_fee_vnd??data.cancellation_request.fee_vnd??0).toLocaleString("vi-VN")} VND{Number(o.accepted_deposit_vnd??0)>0?" — kept out of the deposit refund.":" — the customer must pay them before the order is cancelled."}</p>
   {data.cancellation_request.status==="Pending"&&!salesView&&data.can_operate&&<div className="staff-order-form"><label><span>Note to the customer (required to reject)</span><textarea maxLength={500} value={form.cancel_note??""} onChange={e=>setForm({...form,cancel_note:e.target.value})}/></label>
    <button disabled={busy} onClick={()=>act("decide-cancellation",{request_id:data.cancellation_request!.request_id,decision:"approve"})}>Approve cancellation</button>
    <button className="staff-order-outline" disabled={busy||!(form.cancel_note??"").trim()} onClick={()=>act("decide-cancellation",{request_id:data.cancellation_request!.request_id,decision:"reject",note:form.cancel_note})}>Reject — order continues</button></div>}
   {data.cancellation_request.status==="Approved"&&<p className="staff-order-muted">Approved. Waiting for the customer to pay until {data.cancellation_request.pay_due_at?new Date(data.cancellation_request.pay_due_at).toLocaleString("vi-VN"):"—"}; otherwise the order continues.</p>}
  </section>}
  {cancelOpen&&canCancel&&<section className="cd-action is-warning" aria-label="Cancel order"><h3>Cancel this order?</h3><p className="staff-order-muted">{data.payments.some(p=>p.status==="Succeeded")?"Captured payments will be refunded in full (simulated) without a cancellation fee.":"No payment has been captured; no refund is needed."}</p><div className="staff-order-form">{field("Cancellation reason","reason",true)}<button className="staff-order-danger" disabled={busy||!form.reason?.trim()} onClick={()=>act("cancel-order")}>Confirm cancellation</button><button className="staff-order-outline" onClick={()=>setCancelOpen(false)}>Keep order</button></div></section>}
  {actionable&&step&&<section className="cd-action" aria-label="Order step">{step.to&&<p className="cd-line">→ <StatusBadge status={step.to}/></p>}<div className="staff-order-form">{step.body}</div></section>}
 </>;

 const files=o.design_files;
 const summary=block("Order",facts([["Order number",o.order_number],["Quotation",<button type="button" className="cd-more" onClick={()=>goTab("quote")}>Price on this order</button>],["Created",when(o.created_at)],["Status",<StatusBadge status={String(o.status)}/>],["Product",<>{o.product_name_snapshot} <code>{o.sku_snapshot}</code></>],["Sizes",sizes.map(([s,q])=>`${s}: ${q}`).join(" · ")],["Quantity",qty],["Order total",vnd(total)]]));
 // The physical sample: where it is, and the one thing to do with it now.
 const sampleDate=(value:unknown)=>value?when(String(value)):null;
 const sample=block("Sample",o.sample_choice==="Skipped"?none("No physical sample for this order."):<>
  {facts([["Started",sampleDate(o.sample_started_at)],["Sent",sampleDate(o.sample_dispatched_at)],["Courier",o.sample_carrier],["Tracking number",o.sample_tracking],["Delivered",sampleDate(o.sample_delivered_at)],["Customer answers by",sampleDate(o.sample_response_due_at)],["Approved",sampleDate(o.sample_approved_at)]])}
  {actionable&&["DigitalDesignApproved","SampleInPreparation","SampleShipped"].includes(o.status)&&<div className="staff-order-form">{step?.body}</div>}
 </>);
 const files_=block("Files of this order",<>
  <DesignSpec spec={o.design_spec}/><CustomerChanges changed={files?.customer_changed}/>
  {files?<DesignFiles front={file(files.front_asset_id)} back={file(files.back_asset_id)} left={file(files.left_asset_id)} right={file(files.right_asset_id)} logos={(files.logo_asset_ids as string[]).map(a=>({...file(a)!,...((files.vector_asset_ids??[]) as string[]).includes(a)?{vectorUrl:`${file(a)!.url}${salesView?"&":"?"}format=svg`}:{}}))} drawing={file(files.drawing_asset_id)} others={((files.extra_asset_ids??[]) as string[]).map(a=>file(a)!)}/>:none("This order was placed before design files were saved with orders.")}
  {!salesView&&data.can_operate&&!["Cancelled","Completed"].includes(o.status)&&((files?.logo_asset_ids??[]) as string[]).map((logo,i,all)=><label key={logo} className="cd-upload"><span>{all.length>1?`Replace logo file ${i+1}`:"Replace logo file"}</span><input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void attachDrawing(f,logo);}}/></label>)}
  {!salesView&&data.can_operate&&o.status!=="Cancelled"&&<label className="cd-upload"><span>{files?.drawing_asset_id?"Replace technical drawing":"Upload technical drawing"}</span><input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void attachDrawing(f);}}/></label>}
 </>);

 const quote=block("Price of this order",<>
  <p className="cd-line"><b>{o.product_name_snapshot}</b> <code>{o.sku_snapshot}</code>{sizes.map(([s,q])=><span className="cd-chip" key={s}>{s}: {q}</span>)}</p>
  <MoneySummary className="staff-order-money" totalLabel="Total" total={vnd(total)} rows={[[`Subtotal (merchandise, ${qty} pcs)`,vnd(o.merchandise_subtotal_vnd)],["Design fee",vnd(o.design_fee_vnd)],...(Number(o.sample_fee_vnd)>0?[["Sample fee",vnd(o.sample_fee_vnd)] as const]:[]),[o.merge_opt_in?"Flexible discount":"Discount",o.merge_opt_in?`− ${vnd(o.merge_discount_vnd)}`:vnd(0)],["Shipping",vnd(o.shipping_vnd)],["Tax (demo)",vnd(o.tax_vnd)]]}/>
  <p className="cd-empty">Price, design and address are snapshots and can’t be edited.</p>
 </>);

 const payment=<>
  {block("Payments",<>
   <div className="staff-order-ledger"><div><span>Deposit (simulated)</span>{depositAttempt&&<StatusBadge status={depositAttempt.status}/>}<b>{vnd(deposit)}</b></div><div><span>Balance (simulated)</span><StatusBadge status={balanceAttempt?.status??(balanceOverdue(o)?"Overdue":o.status==="DeliveredAwaitingBalance"?"Due":o.status==="Completed"?"Settled":"Locked")}/><b>{vnd(balance)}</b></div></div>
   <p className="cd-empty">{balanceOverdue(o)?`Overdue since ${when(o.balance_due_at)}. No late fee, cancellation or completion; the Customer and Sales Admin were notified.`:o.balance_due_at?`Balance due by ${when(o.balance_due_at)}.`:"Due 7 calendar days from receipt or automatic receipt confirmation."}</p>
   {data.payments.length>0&&<details className="cd-fold"><summary>Payment transactions ({data.payments.length})</summary><ul className="cd-rows">{data.payments.map(p=><li key={p.payment_attempt_id}><b>{p.purpose==="DEPOSIT"?"Deposit":p.purpose==="BALANCE"?"Balance":p.purpose==="SERVICE_FEE"?"Service fee":p.purpose}</b><span>{vnd(p.amount_vnd)}</span><StatusBadge status={p.status}/><time>{when(p.created_at)}</time></li>)}</ul></details>}
   {data.refunds.length>0&&<><h4>Refunds (simulated, no bank contacted)</h4>{data.refunds.map(r=><div key={r.refund_id} className="staff-order-refund"><div className="staff-order-ledger"><div><span>Refund · requested {when(r.requested_at)}{r.failure_reason&&<small>{r.failure_reason}</small>}</span><StatusBadge status={r.status}/><b>{vnd(r.amount_vnd)}</b></div></div>{!salesView&&data.can_operate&&r.status==="Pending"&&<div className="staff-order-form"><button disabled={busy} onClick={()=>act("settle-refund",{refund_id:r.refund_id,outcome:"Succeeded"})}>Record refund success</button>{field("Failure reason","failure_reason")}<button className="staff-order-outline" disabled={busy||!form.failure_reason?.trim()} onClick={()=>act("settle-refund",{refund_id:r.refund_id,outcome:"Failed"})}>Record refund failure</button></div>}</div>)}{!salesView&&data.can_operate&&refundRetry&&<button disabled={busy} onClick={()=>act("request-refunds")}>Retry failed refund</button>}</>}
  </>)}
  {block("Contract",<>{latest?<><p className="cd-line"><b>{`Contract v${latest.version}`}</b><StatusBadge status={latest.status}/><span>{latest.signed_at?`Signed ${when(latest.signed_at)}`:"Not signed"}</span>{latest.pdf_storage_key&&<a href={`/api/admin/orders/${id}/contracts/${latest.contract_id}/pdf`} target="_blank" rel="noreferrer">Open contract PDF</a>}</p>{data.contracts.length>1&&<details><summary>Earlier versions</summary>{data.contracts.slice(1).map(c=><p key={c.contract_id} className="cd-empty">v{c.version} · {c.status}{c.pdf_storage_key&&<> · <a href={`/api/admin/orders/${id}/contracts/${c.contract_id}/pdf`} target="_blank" rel="noreferrer">PDF</a></>}</p>)}</details>}</>:o.status==="PendingContract"&&actionable?null:none("No contract yet. It can be generated after the physical sample is approved.")}{o.status==="PendingContract"&&actionable&&<div className="staff-order-form">{step?.body}</div>}</>)}
  {block("Buyer",facts([["Legal name",o.buyer_legal_name],["Buyer type",<>{o.buyer_type}{o.buyer_type==="Individual"&&qty>99&&<> <span className="pipeline-badge" title="Large individual order: confirm the buyer with the Customer.">Individual over 99 pcs — confirm buyer</span></>}</>],["Tax ID",o.buyer_tax_id],["Citizen ID",o.citizen_id_last4?`•••• ${o.citizen_id_last4}`:null],["Signer position",o.signer_position],["Contact",o.contact_phone?`${o.contact_phone} · ${o.contact_email}`:null]]))}
 </>;

 const plan=o.merge_opt_in?`Flexible · ${o.merge_policy_version}`:"Standard · 7 calendar days from verified deposit";
 const production=<>
  {block("Production plan",<>{facts([["Production plan",plan],["Production started",o.production_started_at?when(o.production_started_at):null],["Latest due date",data.readiness?day(data.readiness.production_due_date):null],["Batch wait ends",o.merge_opt_in&&data.readiness?day(data.readiness.last_waiting_date):null]])}{o.merge_opt_in&&<p className="cd-empty">This order can be merged with others. <a href="/admin/production-planning">Production planning</a></p>}</>)}
  {block("Shipments",shipment??none("Nothing has been shipped yet."))}
  {block("Delivery",facts([["Recipient",`${o.recipient_name} · ${o.phone}`],["Ship to",`${o.address_line}, ${o.ward}, ${o.province}`],["Needed by",o.needed_by?day(o.needed_by):null]]))}
 </>;

 const due=o.estimated_delivery_from?range(o.estimated_delivery_from,o.estimated_delivery_to):data.readiness?day(data.readiness.production_due_date):null;
 return render({
  status:String(o.status),product:o.product_name_snapshot,quantity:qty,number:o.order_number,total:vnd(total),
  deposit:<>{vnd(deposit)}{depositAttempt&&<> <StatusBadge status={depositAttempt.status}/></>}</>,balance:vnd(balance),delivery:due,
  buyer:o.buyer_type,buyerName:o.buyer_legal_name,phone:o.contact_phone,actionable:!!(actionable||pendingCancel),taxId:o.buyer_tax_id||null,address:`${o.address_line}, ${o.ward}, ${o.province}`,plan,
  action,alert,urgent:pendingCancel?`Cancellation request · ${data.cancellation_request!.status}`:undefined,designVersion:o.design_version_id,
  end:o.status==="Cancelled"?<span className="cd-lost">Lost</span>:canCancel?<button type="button" className="cd-lost-button" aria-expanded={cancelOpen} onClick={()=>setCancelOpen(x=>!x)}>Cancel order</button>:null,
  order:<>{summary}{sample}{files_}</>,quote,payment,production,
  history:data.events.filter(e=>!e.details?.auto).map(e=>({at:e.created_at,actor:"Order",text:[label(e.event_type),detail(e.details)].filter(Boolean).join(" · ")})),
 },<StatusBadge status={String(o.status)}/>);
}
