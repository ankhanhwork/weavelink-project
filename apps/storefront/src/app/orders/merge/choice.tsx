"use client";
import {problemText} from "../../../lib/problem";
import {CheckoutHeader,QuotePrices,vnd} from "../checkout";
import {useEffect,useState} from "react";
import {leaveTo} from "@weavelink/auth/unsaved-guard";
import {BATCH_POLICY_VERSION,batchPolicySections,type PolicyRules} from "../../../../../../packages/domain/production/batch-policy";

// MFG-10 v5.1 (S30/S31): order alone, or join a batch at a price between the two tiers. Joining is a free
// registration; the contract and deposit follow after the batch closes. Joining needs the Batch policy accepted.
type Option={target:number;batch_id:string|null;ready:number;reserved:number;closes_on:string;estimated_delivery:string;batch_subtotal_vnd:number};
type Batch={eligible:boolean;quantity?:number;alone_subtotal_vnd?:number;policy?:PolicyRules;options:Option[]};
const day=(d:string)=>new Date(`${d}T00:00:00`).toLocaleDateString("vi-VN");

export function ProductionChoice({quoteId}:{quoteId:string}){
 const[q,setQ]=useState<QuotePrices|null>(null),[batch,setBatch]=useState<Batch|null>(null),[neededBy,setNeededBy]=useState(""),[pick,setPick]=useState("alone"),[agreed,setAgreed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [checking,setChecking]=useState(false);
 const keep=()=>{const j=new URLSearchParams(window.location.search).get("journey_id");return j&&/^[a-f0-9-]{36}$/i.test(j)?`&journey_id=${j}`:"";};
 useEffect(()=>{const ctl=new AbortController();
  fetch(`/api/orders/quote/${quoteId}${neededBy?`?needed_by=${neededBy}`:""}`,{cache:"no-store",signal:ctl.signal}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(b.error?.message??"Could not load the quote.");if(ctl.signal.aborted)return;setQ(b.quote);setBatch(b.batch);
   if(!b.batch?.eligible)leaveTo(`/orders/summary?quote_id=${quoteId}${keep()}`);}).catch(e=>{if(e.name!=="AbortError")setError(e.message);}).finally(()=>{if(!ctl.signal.aborted)setChecking(false);});
  return()=>ctl.abort();},[quoteId,neededBy]);
 const options=batch?.options??[],key=(o:Option)=>`${o.target}:${o.batch_id??"new"}`,chosen=options.find(o=>key(o)===pick);
 const extras=q?Number(q.shipping_vnd)+Number(q.tax_vnd)+Number(q.design_fee_vnd)+Number(q.sample_fee_vnd):0;
 async function save(){setBusy(true);setError("");try{
  const body=chosen?{choice:"batch",target:chosen.target,batch_id:chosen.batch_id,needed_by:neededBy,policy_version:BATCH_POLICY_VERSION}:{choice:"alone"};
  const r=await fetch(`/api/orders/quote/${quoteId}/production-choice`,{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":crypto.randomUUID()},body:JSON.stringify(body)}),b=await r.json();
  if(!r.ok)throw Error(b.error?.message??"Could not save your choice.");leaveTo(`/orders/summary?quote_id=${b.quote_id}${keep()}`);
 }catch(e){setError(problemText(e,"Could not save your choice."));}finally{setBusy(false);}}
 const min=new Date(Date.now()+86400000).toISOString().slice(0,10),alone=q?Number(q.total_vnd):0;
 const select=(k:string)=>{setPick(k);if(k==="alone")setAgreed(false);};
 return <main className="orders-page order-create checkout order-choice">
  <CheckoutHeader title="Quotation">Order alone or join a batch</CheckoutHeader>
  {error&&<p role="alert" className="order-alert">{error}</p>}
  {!q||!batch?<p className="order-muted">Loading…</p>:<div className="order-create-grid"><div className="order-create-fields">
   <p className="order-choice-note">Save by sharing a production run with orders using the same garment, fabric and colour. Your print stays unique. Joining is free. You sign and pay the deposit after the batch closes. Until then, delivery dates are estimates.</p>
   <section className="order-card order-panel bp-date"><label htmlFor="needed_by"><strong>When do you need the garments?</strong></label><input id="needed_by" type="date" min={min} value={neededBy} onChange={e=>{setChecking(true);setError("");setBatch({...batch,options:[]});setNeededBy(e.target.value);select("alone");}}/>{!neededBy&&<small className="order-muted">Enter your date to see which batches can deliver in time.</small>}</section>
   <div className="bp-options" role="radiogroup" aria-label="Production option">
    <label className={`bp-card${pick==="alone"?" is-picked":""}`}><input type="radio" name="choice" checked={pick==="alone"} onChange={()=>select("alone")}/>
     <span className="bp-name">Order alone</span><span className="bp-price">{vnd(alone)}</span><span className="bp-meta">Production starts right after your deposit.</span></label>
    {options.map(o=>{const saving=Number(batch.alone_subtotal_vnd)-o.batch_subtotal_vnd;return <label key={key(o)} className={`bp-card${pick===key(o)?" is-picked":""}`}><input type="radio" name="choice" checked={pick===key(o)} onChange={()=>select(key(o))}/>
     <span className="bp-name">{o.batch_id?`Join Batch ${o.target}`:`Start a new Batch ${o.target}`}{saving>0&&<em className="bp-save"><span>You save</span> {vnd(saving)}</em>}</span>
     <span className="bp-price">{vnd(Number(o.batch_subtotal_vnd)+extras)}</span>
     <span className="bp-meta">{o.batch_id?`${o.ready} ready · ${o.reserved} waiting · target ${o.target}`:`New batch · target ${o.target}`}</span>
     <span className="bp-meta"><span>Closing date</span> · {day(o.closes_on)}</span>
     <span className="bp-meta"><span>Estimated delivery</span> · {day(o.estimated_delivery)}</span></label>;})}
   </div>
   {checking&&<p role="status">Checking availability…</p>}
   {neededBy&&!checking&&!error&&!options.length&&<p className="order-muted">No batch can deliver by this date. Order alone, or choose a later date.</p>}
   {chosen&&batch.policy&&<section className="order-card order-panel bp-policy" aria-labelledby="bp-policy-title"><h2 id="bp-policy-title">Batch policy</h2>
    <p className="order-muted">Please read the full policy before you join. Version {BATCH_POLICY_VERSION}.</p>
    <div className="bp-policy-body" tabIndex={0}>{batchPolicySections(batch.policy).map(s=><section key={s.title}><h3>{s.title}</h3><ul>{s.items.map(t=><li key={t}>{t}</li>)}</ul></section>)}</div>
    <label className="order-choice-consent"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/><span>I have read and agree to the Batch policy.</span></label></section>}
  </div><aside className="order-card quote-summary checkout-price">
   <QuotePrices quote={q} quantity={batch.quantity??0} subtotal={chosen?Number(chosen.batch_subtotal_vnd):undefined} total={chosen?Number(chosen.batch_subtotal_vnd)+extras:undefined}/>
   <p className="bp-side-name">{chosen?(chosen.batch_id?`Join Batch ${chosen.target}`:`Start a new Batch ${chosen.target}`):"Order alone"}</p>
   <button type="button" className="order-primary" disabled={busy||checking||(!!chosen&&!agreed)} onClick={save}>{busy?"Saving…":chosen?"Join batch and continue":"Continue"}</button>
   {chosen&&!agreed&&<p className="order-muted">Tick “I have read and agree” to join.</p>}</aside></div>}
 </main>;
}
