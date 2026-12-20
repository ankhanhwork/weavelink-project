"use client";
import {Breadcrumbs} from "../../breadcrumbs";
import {useEffect,useState} from "react";
import {leaveTo} from "@weavelink/auth/unsaved-guard";

// MFG-10 v5.0 (S30/S31): order alone, or join a batch at the batch target's price tier. Joining is a free
// registration; the contract and deposit follow after the batch closes.
type Quote={quote_id:string;merchandise_subtotal_vnd:number;shipping_vnd:number;tax_vnd:number;design_fee_vnd:number;sample_fee_vnd:number;total_vnd:number};
type Option={target:number;batch_id:string|null;ready:number;reserved:number;closes_on:string;estimated_delivery:string;batch_subtotal_vnd:number};
type Batch={eligible:boolean;quantity?:number;alone_subtotal_vnd?:number;options:Option[]};
const vnd=(n:unknown)=>`${Number(n??0).toLocaleString("vi-VN")} VND`;
const day=(d:string)=>new Date(`${d}T00:00:00`).toLocaleDateString("vi-VN");

export function ProductionChoice({quoteId}:{quoteId:string}){
 const[q,setQ]=useState<Quote|null>(null),[batch,setBatch]=useState<Batch|null>(null),[neededBy,setNeededBy]=useState(""),[pick,setPick]=useState("alone"),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const keep=()=>{const j=new URLSearchParams(window.location.search).get("journey_id");return j&&/^[a-f0-9-]{36}$/i.test(j)?`&journey_id=${j}`:"";};
 useEffect(()=>{const ctl=new AbortController();
  fetch(`/api/orders/quote/${quoteId}${neededBy?`?needed_by=${neededBy}`:""}`,{cache:"no-store",signal:ctl.signal}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(b.error?.message??"Could not load the quote.");setQ(b.quote);setBatch(b.batch);
   if(!b.batch?.eligible)leaveTo(`/orders/summary?quote_id=${quoteId}${keep()}`);}).catch(e=>{if(e.name!=="AbortError")setError(e.message);});
  return()=>ctl.abort();},[quoteId,neededBy]);
 const options=batch?.options??[],key=(o:Option)=>`${o.target}:${o.batch_id??"new"}`,chosen=options.find(o=>key(o)===pick);
 const extras=q?Number(q.shipping_vnd)+Number(q.tax_vnd)+Number(q.design_fee_vnd)+Number(q.sample_fee_vnd):0;
 async function save(){setBusy(true);setError("");try{
  const body=chosen?{choice:"batch",target:chosen.target,batch_id:chosen.batch_id,needed_by:neededBy}:{choice:"alone"};
  const r=await fetch(`/api/orders/quote/${quoteId}/production-choice`,{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":crypto.randomUUID()},body:JSON.stringify(body)}),b=await r.json();
  if(!r.ok)throw Error(b.error?.message??"Could not save your choice.");leaveTo(`/orders/summary?quote_id=${b.quote_id}${keep()}`);
 }catch(e){setError(e instanceof Error?e.message:"Could not save your choice.");}finally{setBusy(false);}}
 const min=new Date(Date.now()+86400000).toISOString().slice(0,10);
 return <main className="order-detail order-choice">
  <Breadcrumbs trail={[["My orders","/orders"],["Choose production option"]]}/>
  <div className="order-detail-head"><h1>Order alone or join a batch</h1></div>
  {error&&<p role="alert" className="order-alert">{error}</p>}
  {!q||!batch?<p className="order-muted">Loading…</p>:<div className="order-detail-layout"><div className="order-detail-main">
   <p className="order-choice-note">A batch sews several small orders of the same garment, fabric and colour together, so everyone pays a bigger-order price. Your print stays your own. Joining is free: you sign and pay the deposit only after the batch closes. Until then the delivery date is an estimate.</p>
   <label>When do you need the garments? <input type="date" min={min} value={neededBy} onChange={e=>{setNeededBy(e.target.value);setPick("alone");}}/></label>
   <fieldset className="order-choice-options"><legend className="order-choice-title">Choose</legend>
    <label><input type="radio" name="choice" checked={pick==="alone"} onChange={()=>setPick("alone")}/> <strong>Order alone</strong> — {vnd(Number(q.merchandise_subtotal_vnd)+extras)}; production starts after your deposit.</label>
    {!neededBy?<p className="order-muted">Enter your date to see batches.</p>:!options.length?<p className="order-muted">No batch can deliver by this date. Order alone, or choose a later date.</p>:
     options.map(o=><label key={key(o)}><input type="radio" name="choice" checked={pick===key(o)} onChange={()=>setPick(key(o))}/> <strong>{o.batch_id?`Join Batch ${o.target}`:`Start a new Batch ${o.target}`}</strong> — {vnd(o.batch_subtotal_vnd+extras)} (save {vnd(Number(batch.alone_subtotal_vnd)-o.batch_subtotal_vnd)})
      <br/><span className="order-muted">{o.batch_id?`Ready ${o.ready} · waiting for sample ${o.reserved} · target ${o.target}`:`You are the first · target ${o.target}`} · closes {day(o.closes_on)} · estimated delivery {day(o.estimated_delivery)}</span></label>)}
   </fieldset>
   <p className="order-muted">If the batch is below 70% of its target on the closing date, we notify you and you can wait once more or order alone. If too few customers sign after closing, you can wait for the next batch, order alone or cancel with a full deposit refund.</p>
  </div><aside className="order-detail-side"><button type="button" className="order-primary" disabled={busy||(pick!=="alone"&&!chosen)} onClick={save}>{busy?"Saving…":"Continue"}</button></aside></div>}
 </main>;
}
