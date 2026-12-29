"use client";
import {problemText} from "../../../lib/problem";
import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import {useEffect,useState} from "react";

// MFG-10 v5.0 S35: batch status of one order, and switching to order alone when the batch is short or cancelled.
type Info={state:string;status:string;target:number;floor:number;ready:number;reserved:number;signed:number;closes_on:string;signing_deadline:string|null;extended:boolean;
 batch_subtotal_vnd:number;alone_subtotal_vnd:number;can_order_alone:boolean;unplaced:boolean;contract_ready:boolean;price_target:number|null;official_delivery?:string|null};
const vnd=(n:unknown)=>`${Number(n??0).toLocaleString("vi-VN")} VND`;
const day=(d:string)=>new Date(`${d}T00:00:00`).toLocaleDateString("vi-VN");
function message(b:Info){
 if(["Left","Expired"].includes(b.state))return "This order is no longer in a batch.";
 if(b.unplaced)return "The batch closed before your sample was approved, and no later batch can deliver by your date. Order alone to keep your order, or cancel it.";
 switch(b.status){
  case "Open":return b.state==="Reserved"?`Your place is held while your sample is approved. The batch closes on ${day(b.closes_on)}${b.extended?" (extended)":""}; if your sample is not approved by then, you move to the next batch that can deliver by your date.`:`You are ready. The batch closes on ${day(b.closes_on)}${b.extended?" (extended)":""}, or earlier when it reaches ${b.target} garments.`;
  case "Signing":return !b.contract_ready?"The batch has closed. Dony is preparing your contract. You get at least one full working day to sign it and pay the deposit.":`The batch has closed. Sign the contract and pay the deposit by ${b.signing_deadline?day(b.signing_deadline):"the deadline"} to keep your place.`;
  case "Confirmed":return "The batch is confirmed. Dony is buying fabric and will start production.";
  case "Shortfall":return b.extended?"The batch is still short after its extension. Order alone now, or cancel your order.":`The batch reached only ${b.ready} of ${b.target} garments on its closing date. You can wait while Dony extends it once, or order alone now.`;
  case "Cancelled":return "This batch was cancelled. Order alone to keep your order, or cancel it.";
  case "Completed":return "This batch is finished.";
  default:return "";
 }
}
export function BatchPanel({orderId,onChanged,onLoaded}:{orderId:string;onChanged:()=>void;onLoaded?:(inBatch:boolean)=>void}){
 const[b,setB]=useState<Info|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{fetch(`/api/orders/${orderId}/batch`,{cache:"no-store"}).then(r=>r.ok?r.json():null).then(x=>{setB(x?.batch??null);onLoaded?.(!!x?.batch&&!["Left","Expired"].includes(x.batch.state));}).catch(()=>{});},[orderId]);
 if(!b)return null;
 async function alone(){
  if(!await confirmDialog(`Order alone? Your merchandise price changes to ${vnd(b!.alone_subtotal_vnd)} (+${vnd(Number(b!.alone_subtotal_vnd)-Number(b!.batch_subtotal_vnd))}).`))return;
  setBusy(true);setError("");try{const r=await fetch(`/api/orders/${orderId}/batch`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"order-alone"})}),x=await r.json();
   if(!r.ok)throw Error(x.error?.message??"Could not switch.");setB(null);onChanged();}catch(e){setError(problemText(e,"Could not switch."));}finally{setBusy(false);}
 }
 return <section className="order-card order-batch" aria-label="Batch">
  <h2>Batch {b.target}</h2>
  <p>{message(b)}</p>
  <p className="order-muted">Ready {b.ready} · waiting for sample {b.reserved} · signed {b.signed} · target {b.target} (minimum {b.floor})</p>
  <p className="order-muted">Batch price {vnd(b.batch_subtotal_vnd)} · ordering alone {vnd(b.alone_subtotal_vnd)}</p>
  {!!b.price_target&&<p>{`The batch reached ${b.price_target} garments, so you pay the lower Batch ${b.price_target} price.`}</p>}
  {b.official_delivery&&<p>Official delivery date: <b>{day(b.official_delivery)}</b></p>}
  {error&&<p role="alert" className="order-alert">{error}</p>}
  {b.can_order_alone&&<button type="button" className="order-outline" disabled={busy} onClick={alone}>{busy?"Switching…":"Order alone instead"}</button>}
 </section>;
}
